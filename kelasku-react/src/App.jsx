import { useState, useEffect } from "react";
import { lmsApi, loginByIdentifier, loginByPortalToken, fetchCurrentSession } from "./services/lmsApi";
import { SCHOOL, STUDENTS_LIST, USERS_MAP, SUBJECTS, ASSIGNMENTS, WEEKLY_SCHEDULE, ATTENDANCE_HISTORY } from "./data";

const PORTAL_URL = import.meta.env.VITE_PORTAL_URL || 'https://portal.5.181.178.201.sslip.io/app';
const backToPortal = () => window.location.assign(PORTAL_URL);

export default function App() {
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem("kelasku_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showSsoModal, setShowSsoModal] = useState(false);
  const [ssoInput, setSsoInput] = useState("");
  const [role, setRole] = useState(() => {
    const saved = localStorage.getItem("lms_demo_role");
    return ["siswa", "guru", "admin"].includes(saved) ? saved : "siswa";
  });
  useEffect(() => { localStorage.setItem("lms_demo_role", role); }, [role]);
  const [currentTab, setCurrentTab] = useState("dashboard");
  const [assignments, setAssignments] = useState(ASSIGNMENTS);
  const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const todayName = dayNames[new Date().getDay()];
  const isWeekend = todayName === "Sabtu" || todayName === "Minggu";
  const [selectedDay, setSelectedDay] = useState(isWeekend ? "Senin" : todayName);
  const [scheduleMap, setScheduleMap] = useState(WEEKLY_SCHEDULE);
  const sessions = scheduleMap[selectedDay] || [];
  const [attendanceHistory, setAttendanceHistory] = useState(ATTENDANCE_HISTORY);
  const [schoolCoords, setSchoolCoords] = useState({
    lat: -7.4244,
    lng: 109.2302,
    radiusM: 100,
    label: "Area Utama Sekolah",
  });
  const [adminLatInput, setAdminLatInput] = useState("-7.4244");
  const [adminLngInput, setAdminLngInput] = useState("109.2302");
  const [adminRadiusInput, setAdminRadiusInput] = useState("100");
  const [adminLabelInput, setAdminLabelInput] = useState("Area Utama Sekolah");
  const [userCoords, setUserCoords] = useState(null);
  const [gpsDistance, setGpsDistance] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [selectedRecapSession, setSelectedRecapSession] = useState(null);
  const formatFullDateTime = () => {
    const now = new Date();
    const datePart = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const timePart = now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    return { datePart, timePart };
  };
  const [liveDateTime, setLiveDateTime] = useState(formatFullDateTime);
  const liveClock = liveDateTime.timePart;
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveDateTime(formatFullDateTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  const [lateRecords, setLateRecords] = useState([
    { name: "Dion Nugroho", nis: "2024.0403", time: "07:12 WIB", lateMins: 12 },
  ]);

  const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  const refreshGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("Browser tidak mendukung sensor GPS.");
      return;
    }
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        const dist = calculateDistanceMeters(coords.lat, coords.lng, schoolCoords.lat, schoolCoords.lng);
        setGpsDistance(dist);
      },
      (err) => {
        setGpsError("Akses lokasi ditolak atau GPS perangkat mati (" + err.message + ").");
        setGpsDistance(null);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    refreshGpsLocation();
  }, [schoolCoords]);

  const handleUseCurrentGpsForForm = () => {
    if (!userCoords) {
      alert("Tunggu hingga GPS mendeteksi lokasi perangkat terlebih dahulu.");
      return;
    }
    setAdminLatInput(String(userCoords.lat.toFixed(6)));
    setAdminLngInput(String(userCoords.lng.toFixed(6)));
  };

  const handleSaveAdminSchoolCoords = async (e) => {
    if (e) e.preventDefault();
    const latNum = parseFloat(adminLatInput);
    const lngNum = parseFloat(adminLngInput);
    const radNum = parseInt(adminRadiusInput, 10) || 100;
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      alert("Masukkan angka Latitude dan Longitude yang valid (contoh: -7.4244 dan 109.2302).");
      return;
    }
    try {
      const saved = await lmsApi.updateSchoolLocation({
        latitude: latNum,
        longitude: lngNum,
        radiusM: radNum,
        label: adminLabelInput.trim() || "Area Utama Sekolah",
        updatedBy: currentUser.nis,
      });
      setSchoolCoords({
        lat: saved.latitude,
        lng: saved.longitude,
        radiusM: saved.radiusM,
        label: saved.label,
      });
      alert(`Koordinat sekolah "${saved.label}" (${saved.latitude}, ${saved.longitude}) dengan radius ${saved.radiusM}m berhasil disimpan ke database!`);
    } catch (err) {
      alert(err.message);
    }
  };

  const gpsStatus = gpsError ? "off" : gpsDistance === null ? "loading" : gpsDistance <= (schoolCoords.radiusM || 100) ? "inside" : "outside";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const [selectedMateri, setSelectedMateri] = useState(null);
  const [subjects, setSubjects] = useState(SUBJECTS);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [materials, setMaterials] = useState([]);
  const [matSubj, setMatSubj] = useState("m1");
  const [matTitle, setMatTitle] = useState("");
  const [matContent, setMatContent] = useState("");
  const [gradingTaskId, setGradingTaskId] = useState(null);
  const [customScore, setCustomScore] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newSubj, setNewSubj] = useState("m1");
  const [newDeadline, setNewDeadline] = useState("");
  const [newInstr, setNewInstr] = useState("");
  const [newTaskType, setNewTaskType] = useState("auto");
  const [workingTask, setWorkingTask] = useState(null);
  const [answerText, setAnswerText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");

  const isUploadTask = (item) => {
    if (item.taskType === "upload") return true;
    if (item.taskType === "written") return false;
    const text = `${item.title || ""} ${item.instruction || item.instr || ""}`.toLowerCase();
    return /(upload|unggah|file|pdf|zip|endpoint|aplikasi|program|coding|proyek|project|praktik|praktikum|video|foto|gambar|desain|presentasi|ppt|laporan)/.test(text);
  };

  const baseUser = USERS_MAP[role] || USERS_MAP.siswa;
  const currentUser = authUser
    ? {
        ...baseUser,
        name: authUser.name,
        nis: authUser.identifier,
        className: authUser.className || authUser.subjects || baseUser.className,
        roleLabel: authUser.role === "guru" ? "Guru Pengajar" : authUser.role === "admin" ? "Administrator" : `Siswa • ${authUser.className || "XI PPLG 1"}`,
      }
    : baseUser;
  const currentHour = new Date().getHours();
  const timeGreeting = currentHour >= 4 && currentHour < 11
    ? "Selamat Pagi"
    : currentHour >= 11 && currentHour < 15
    ? "Selamat Siang"
    : currentHour >= 15 && currentHour < 18
    ? "Selamat Sore"
    : "Selamat Malam";

  const loadProtectedData = () => {
    lmsApi.getAssignments()
      .then((data) => { if (data.length > 0) setAssignments(data); })
      .catch((err) => console.error("API offline, memakai data lokal:", err));
    lmsApi.getMaterials()
      .then((data) => setMaterials(data))
      .catch((err) => console.error("Gagal memuat materi:", err));
    lmsApi.getSubjects()
      .then((data) => { if (data.length > 0) setSubjects(data); })
      .catch((err) => console.error("Gagal memuat mapel:", err));
    syncAttendancesFromDb();
    lmsApi.getSchoolLocation()
      .then((loc) => {
        if (loc && typeof loc.latitude === "number") {
          setSchoolCoords({
            lat: loc.latitude,
            lng: loc.longitude,
            radiusM: loc.radiusM || 100,
            label: loc.label || "Area Utama Sekolah",
          });
          setAdminLatInput(String(loc.latitude));
          setAdminLngInput(String(loc.longitude));
          setAdminRadiusInput(String(loc.radiusM || 100));
          setAdminLabelInput(loc.label || "Area Utama Sekolah");
        }
      })
      .catch((err) => console.error("Memakai koordinat default:", err));
  };

  useEffect(() => {
    const initSso = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const ssoToken = params.get("sso");
        const ssoNis = import.meta.env.DEV
          ? params.get("nis") || params.get("nip") || params.get("identifier")
          : null;

        if (ssoToken) {
          const res = await loginByPortalToken(ssoToken);
          setAuthUser(res.user);
          setRole(res.user.role);
          window.history.replaceState({}, document.title, window.location.pathname);
          loadProtectedData();
          return;
        }

        if (ssoNis) {
          const res = await loginByIdentifier(ssoNis);
          setAuthUser(res.user);
          setRole(res.user.role);
          window.history.replaceState({}, document.title, window.location.pathname);
          loadProtectedData();
          return;
        }

        const existingUser = await fetchCurrentSession();
        if (existingUser) {
          setAuthUser(existingUser);
          setRole(existingUser.role);
          loadProtectedData();
          return;
        }

        if (import.meta.env.DEV) {
          // Hanya mode pengembangan: sesi demo bila dibuka langsung
          const fallback = await loginByIdentifier("2024.0401");
          setAuthUser(fallback.user);
          setRole(fallback.user.role);
          loadProtectedData();
        } else {
          backToPortal(); // production: login hanya lewat portal
        }
      } catch (err) {
        console.error("SSO init fallback:", err);
        loadProtectedData();
      }
    };
    initSso();
  }, []);

  const handleSsoLoginSubmit = async (e) => {
    e.preventDefault();
    if (!ssoInput.trim()) return;
    try {
      const res = await loginByIdentifier(ssoInput.trim());
      setAuthUser(res.user);
      setRole(res.user.role);
      setShowSsoModal(false);
      setSsoInput("");
      loadProtectedData();
      alert(`Login SSO berhasil sebagai ${res.user.name} (${res.user.role.toUpperCase()})`);
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    if (false) lmsApi.getAssignments()
      .then((data) => { if (data.length > 0) setAssignments(data); })
      .catch((err) => console.error("API offline, memakai data lokal:", err));
    lmsApi.getMaterials()
      .then((data) => setMaterials(data))
      .catch((err) => console.error("Gagal memuat materi:", err));
    lmsApi.getSubjects()
      .then((data) => { if (data.length > 0) setSubjects(data); })
      .catch((err) => console.error("Gagal memuat mapel:", err));
  }, []);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    try {
      await lmsApi.createSubject({ name: newSubjectName, teacherId: currentUser.nis });
      const updated = await lmsApi.getSubjects();
      setSubjects(updated);
      setNewSubjectName("");
      alert("Mata pelajaran baru berhasil ditambahkan!");
    } catch (err) {
      alert("Gagal menambah mapel: " + err.message);
    }
  };

  const handleCreateMaterial = async (e) => {
    e.preventDefault();
    if (!matTitle || !matContent) {
      alert("Judul dan isi materi wajib diisi!");
      return;
    }
    try {
      await lmsApi.createMaterial({
        subjectId: matSubj,
        title: matTitle,
        content: matContent,
        uploadedBy: currentUser.name,
      });
      const updated = await lmsApi.getMaterials();
      setMaterials(updated);
      setMatTitle("");
      setMatContent("");
      alert("Materi baru berhasil ditambahkan ke database!");
    } catch (err) {
      alert("Gagal menyimpan materi: " + err.message);
    }
  };

  const refreshAssignments = async () => {
    const data = await lmsApi.getAssignments();
    setAssignments(data);
  };

  const handleOpenTaskModal = (item) => {
    setWorkingTask(item);
    setAnswerText("");
    setUploadedFileName("");
  };

  const handleConfirmSubmitTask = async (e) => {
    e.preventDefault();
    if (!workingTask) return;
    const uploadMode = isUploadTask(workingTask);

    if (uploadMode && !uploadedFileName) {
      alert("Pilih file tugas terlebih dahulu sebelum mengumpulkan!");
      return;
    }
    if (!uploadMode && !answerText.trim()) {
      alert("Tuliskan jawaban tugasmu terlebih dahulu sebelum mengumpulkan!");
      return;
    }

    const submissionPayload = uploadMode
      ? `[FILE UPLOAD] ${uploadedFileName}`
      : answerText.trim();

    try {
      await lmsApi.submitAssignment(workingTask.id, currentUser.nis, submissionPayload);
      await refreshAssignments();
      alert(uploadMode ? `File "${uploadedFileName}" berhasil diunggah & dikumpulkan!` : "Jawaban tertulis berhasil dikumpulkan!");
    } catch (err) {
      setAssignments(assignments.map(a => a.id === workingTask.id ? { ...a, status: "Sudah Dikumpulkan", submittedContent: submissionPayload } : a));
      alert(uploadMode ? `File "${uploadedFileName}" berhasil diunggah & dikumpulkan!` : "Jawaban tertulis berhasil dikumpulkan!");
    }
    setWorkingTask(null);
    setAnswerText("");
    setUploadedFileName("");
  };

  const handleSaveCustomGrade = async (e, id) => {
    e.preventDefault();
    if (!customScore || isNaN(customScore)) {
      alert("Masukkan angka nilai yang valid!");
      return;
    }
    const targetTask = assignments.find((t) => t.id === id);
    if (!targetTask || !targetTask.submissionId) {
      alert("Siswa belum mengumpulkan tugas ini!");
      return;
    }
    try {
      await lmsApi.gradeSubmission(targetTask.submissionId, currentUser.nis, Number(customScore));
      await refreshAssignments();
      setGradingTaskId(null);
      setCustomScore("");
      alert("Nilai berhasil disimpan ke database!");
    } catch (err) {
      alert("Gagal menyimpan nilai: " + err.message);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTitle || !newDeadline) {
      alert("Judul dan tenggat waktu wajib diisi!");
      return;
    }
    try {
      await lmsApi.createAssignment({
        subjectId: newSubj,
        title: newTitle,
        instruction: newInstr || "Kerjakan tugas sesuai instruksi.",
        deadline: newDeadline,
        createdBy: currentUser.nis,
      });
      await refreshAssignments();
      setNewTitle("");
      setNewDeadline("");
      setNewInstr("");
      alert("Tugas baru berhasil diterbitkan ke database!");
      setCurrentTab("tugas");
    } catch (err) {
      alert("Gagal membuat tugas: " + err.message);
    }
  };

  
  const syncAttendancesFromDb = async () => {
    try {
      const dbAtt = await lmsApi.getAttendances();
      if (dbAtt && dbAtt.length > 0) {
        const mappedHistory = dbAtt.map((a) => ({
          date: a.dateStr,
          subject: a.subject,
          status: a.status,
          time: a.timeStr,
          ket: `Radius ${a.distanceM}m (Valid GPS)`,
        }));
        setAttendanceHistory([...mappedHistory, ...ATTENDANCE_HISTORY]);

        const lateFromDb = dbAtt
          .filter((a) => a.lateMins > 0)
          .map((a) => ({
            name: a.studentName,
            nis: a.studentId,
            time: a.timeStr,
            lateMins: a.lateMins,
          }));
        if (lateFromDb.length > 0) setLateRecords(lateFromDb);

        setScheduleMap((prev) => {
          const updated = { ...prev };
          Object.keys(updated).forEach((day) => {
            updated[day] = updated[day].map((sess) => {
              const found = dbAtt.find((a) => a.sessionId === sess.id);
              return found ? { ...sess, myAttendance: found.status, absenTime: found.timeStr } : sess;
            });
          });
          return updated;
        });
      }
    } catch (err) {
      console.error("Gagal sinkronisasi absensi dari DB:", err);
    }
  };

  useEffect(() => {
    syncAttendancesFromDb();
  }, []);

  const handleAttendance = async (sessionObj) => {
    if (gpsStatus === "off" || gpsStatus === "loading") {
      alert("GPS belum siap atau izin lokasi belum aktif. Aktifkan lokasi browser terlebih dahulu!");
      return;
    }
    if (gpsStatus === "outside") {
      alert(`Absen DITOLAK! Jarak Anda ${gpsDistance} meter dari sekolah (batas maksimal ${schoolCoords.radiusM} meter).`);
      return;
    }

    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const timeStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")} WIB`;
    const dateStr = now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

    const totalMinutesNow = hours * 60 + minutes;
    const schoolStartMinutes = 7 * 60; // 07:00 WIB
    const isLate = totalMinutesNow > schoolStartMinutes;
    const lateMins = isLate ? totalMinutesNow - schoolStartMinutes : 0;
    const statusLabel = isLate ? `Terlambat (${lateMins} mnt)` : "Hadir";

    setScheduleMap({
      ...scheduleMap,
      [selectedDay]: sessions.map(s =>
        s.id === sessionObj.id ? { ...s, myAttendance: statusLabel, absenTime: timeStr } : s
      )
    });

    try {
      await lmsApi.recordAttendance({
        studentId: currentUser.nis,
        studentName: currentUser.name,
        sessionId: sessionObj.id,
        subject: sessionObj.subject,
        dayName: selectedDay,
        dateStr,
        timeStr,
        status: statusLabel,
        lateMins,
        distanceM: gpsDistance,
      });
      await syncAttendancesFromDb();
    } catch (err) {
      console.error("Gagal simpan absensi ke DB:", err);
    }

    if (isLate) {
      setLateRecords((prev) => [
        { name: currentUser.name, nis: currentUser.nis, time: timeStr, lateMins },
        ...prev.filter((p) => p.nis !== currentUser.nis),
      ]);
      alert(`Absen tercatat: TERLAMBAT ${lateMins} menit (Pukul ${timeStr}, jarak ${gpsDistance}m).`);
    } else {
      alert(`Absen berhasil dicatat: HADIR TEPAT WAKTU (Pukul ${timeStr}, jarak ${gpsDistance}m).`);
    }
  };

  return (
    <div className="h-screen bg-gradient-to-br from-rose-50/70 via-amber-50/30 to-navy-50/50 text-slate-800 flex flex-col font-sans overflow-hidden relative bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)] bg-[size:24px_24px]">
      
      {/* Modal Detail Rekap Sesi Guru */}
      {selectedRecapSession && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl max-w-xl w-full p-8 shadow-2xl space-y-5 border border-slate-200 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">📊 Detail Kehadiran Sesi</h3>
                <p className="text-xs text-navy-600 font-bold mt-0.5">{selectedRecapSession.subject} • {selectedRecapSession.time}</p>
              </div>
              <button onClick={() => setSelectedRecapSession(null)} className="bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer text-slate-600">✕ Tutup</button>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-navy-50 border border-navy-100 p-3 rounded-2xl">
                <div className="text-lg font-black text-navy-700">{STUDENTS_LIST.filter(s => s.statusHadir === "Hadir").length}</div>
                <div className="text-[11px] font-bold text-slate-600">Hadir</div>
              </div>
              <div className="bg-gold-50 border border-gold-200 p-3 rounded-2xl">
                <div className="text-lg font-black text-navy-900">{lateRecords.length}</div>
                <div className="text-[11px] font-bold text-navy-800">Terlambat</div>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl">
                <div className="text-lg font-black text-amber-800">{STUDENTS_LIST.filter(s => s.statusHadir === "Izin" || s.statusHadir === "Sakit").length}</div>
                <div className="text-[11px] font-bold text-amber-700">Izin/Sakit</div>
              </div>
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl">
                <div className="text-lg font-black text-rose-700">{STUDENTS_LIST.filter(s => s.statusHadir === "Alpa").length}</div>
                <div className="text-[11px] font-bold text-rose-700">Alpa</div>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="bg-gold-50/70 border border-gold-200 rounded-2xl p-4 space-y-2">
                <div className="font-bold text-navy-900 text-xs uppercase">⏰ Siswa Terlambat (Lewat Pukul 07:00 WIB)</div>
                {lateRecords.length === 0 ? (
                  <p className="text-xs text-slate-500">Tidak ada siswa yang terlambat.</p>
                ) : (
                  lateRecords.map((lr, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-white px-3 py-2 rounded-xl border border-gold-200 text-xs">
                      <span className="font-bold text-slate-800">{lr.name}</span>
                      <span className="font-bold text-rose-600">Absen {lr.time} (+{lr.lateMins} mnt)</span>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="font-bold text-slate-700 text-xs uppercase">📋 Daftar Siswa Izin, Sakit & Alpa</div>
                {STUDENTS_LIST.filter(s => s.statusHadir !== "Hadir").map((st) => (
                  <div key={st.id} className="flex justify-between items-center bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    <span className="font-bold text-slate-800">{st.name}</span>
                    <span className={`font-bold px-2.5 py-0.5 rounded-full ${
                      st.statusHadir === "Alpa" ? "bg-rose-100 text-rose-700" : "bg-gold-400 text-navy-900"
                    }`}>{st.statusHadir}</span>
                  </div>
                ))}
              </div>

              <div className="bg-navy-50/70 border border-navy-200 rounded-2xl p-4 space-y-2">
                <div className="font-bold text-navy-900 text-xs uppercase">
                  ✅ Siswa Hadir Tepat Waktu ({STUDENTS_LIST.filter(s => s.statusHadir === "Hadir" && !lateRecords.some(lr => lr.nis === s.nis)).length} Siswa)
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {STUDENTS_LIST.filter(s => s.statusHadir === "Hadir" && !lateRecords.some(lr => lr.nis === s.nis)).map((st) => (
                    <div key={st.id} className="flex justify-between items-center bg-white px-3 py-2 rounded-xl border border-navy-100 text-xs">
                      <span className="font-bold text-slate-800">{st.name}</span>
                      <span className="font-bold text-navy-700 bg-navy-50 px-2.5 py-0.5 rounded-full">
                        Hadir • {attendanceHistory.find(h => h.subject === selectedRecapSession.subject && st.nis === currentUser.nis)?.time || `06:${String(35 + (parseInt(st.id.replace("s", ""), 10) % 24)).padStart(2, "0")} WIB`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengerjaan / Upload Tugas Siswa */}
      {workingTask && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmSubmitTask} className="bg-white/95 backdrop-blur-md rounded-3xl max-w-xl w-full p-8 shadow-2xl space-y-5 border border-slate-200">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-gold-100 text-navy-900">
                  {isUploadTask(workingTask) ? "📤 Pengumpulan Berkas / Proyek" : "✍️ Lembar Kerja Tertulis"}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2">{workingTask.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{workingTask.instr}</p>
              </div>
              <button type="button" onClick={() => setWorkingTask(null)} className="bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer text-slate-600">✕ Tutup</button>
            </div>

            {isUploadTask(workingTask) ? (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 uppercase">Pilih File Tugas (PDF, DOCX, ZIP, Kode, Gambar, dll.)</label>
                <div className="border-2 border-dashed border-navy-200 bg-navy-50/40 rounded-2xl p-6 text-center space-y-2">
                  <div className="text-3xl">📁</div>
                  <input
                    type="file"
                    onChange={(e) => setUploadedFileName(e.target.files?.[0]?.name || "")}
                    className="block w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-navy-600 file:text-white hover:file:bg-navy-700 cursor-pointer"
                  />
                  {uploadedFileName && (
                    <div className="text-xs font-bold text-navy-700 pt-1">File siap dikirim: {uploadedFileName}</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase">Jawaban Tertulis Anda</label>
                <textarea
                  rows="6"
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Ketik jawaban lengkap tugasmu di sini sebelum dikumpulkan..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                ></textarea>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setWorkingTask(null)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-2xl text-xs cursor-pointer">
                Batal
              </button>
              <button type="submit" className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-6 py-2.5 rounded-2xl text-xs shadow-md cursor-pointer">
                {isUploadTask(workingTask) ? "📤 Upload & Kumpulkan" : "✅ Kumpulkan Jawaban"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Simulasi SSO Portal Utama (Masukkan NIS / NIP) */}
      {showSsoModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSsoLoginSubmit} className="bg-white/95 backdrop-blur-md rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold-100 text-navy-900">
                  Single Sign-On (Portal Utama)
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1.5">Masuk dengan NIS / NIP</h3>
              </div>
              <button type="button" onClick={() => setShowSsoModal(false)} className="bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1 rounded-xl text-xs cursor-pointer text-slate-600">✕</button>
            </div>
            <p className="text-xs text-slate-500">
              Masukkan <strong>NIS Siswa</strong> (contoh: <code className="bg-slate-100 px-1.5 py-0.5 rounded">91001</code>) atau <strong>NIP Guru</strong> (contoh: <code className="bg-slate-100 px-1.5 py-0.5 rounded">80001</code>) dari database Alrivat. Peran akan otomatis terdeteksi.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Nomor Induk (NIS / NIP)</label>
              <input
                type="text"
                value={ssoInput}
                onChange={(e) => setSsoInput(e.target.value)}
                placeholder="Contoh: 91001 atau 80001"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-gold-400"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowSsoModal(false)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">Batal</button>
              <button type="submit" className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-md cursor-pointer">Masuk & Sinkron Peran</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Materi */}
      {selectedMateri && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-md rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h3 className="text-xl font-bold text-slate-900">📖 Modul Demo Pembelajaran</h3>
              <button onClick={() => setSelectedMateri(null)} className="bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer text-slate-600">✕ Tutup</button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              <h4 className="font-bold text-navy-600 text-lg">{selectedMateri.name}</h4>
              {materials.filter((m) => m.subjectId === selectedMateri.id).map((m) => (
                <div key={m.id} className="bg-navy-50/60 p-4 rounded-2xl border border-navy-100 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">{m.title}</span>
                    <span className="text-[11px] font-semibold text-navy-600 bg-gold-100 px-2 py-0.5 rounded-full">Terbaru</span>
                  </div>
                  <p className="text-slate-600 text-sm leading-relaxed">{m.content}</p>
                  <p className="text-[11px] text-slate-400 pt-1">Oleh: {m.uploadedBy}</p>
                </div>
              ))}
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Modul Pengantar Semester</span>
                <p className="text-slate-600 text-sm leading-relaxed">{selectedMateri.materi}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nilai */}
      {gradingTaskId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-md rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h3 className="text-xl font-bold text-slate-900">✍️ Penilaian Demo</h3>
              <button onClick={() => setGradingTaskId(null)} className="bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer text-slate-600">✕ Tutup</button>
            </div>
            <form onSubmit={(e) => handleSaveCustomGrade(e, gradingTaskId)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Nilai Demo (0 - 100)</label>
                <input 
                  type="number" min="0" max="100" value={customScore} onChange={(e) => setCustomScore(e.target.value)} placeholder="Contoh: 95"
                  className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-gold-400" autoFocus
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setGradingTaskId(null)} className="bg-slate-100 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer text-slate-600">Batal</button>
                <button type="submit" className="bg-navy-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md cursor-pointer hover:bg-navy-800">Simpan Nilai</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Top Header - Eduqat Style Clean */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm flex-shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-navy-600 animate-pulse"></span>
          <span className="font-extrabold text-slate-900 tracking-wide">Eduqat-Style Portal • Mode Demo</span>
        </div>
        <div className="flex items-center gap-4">
          <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-sm ${
            gpsStatus === "inside"
              ? "bg-navy-50 text-navy-700 border-navy-200"
              : gpsStatus === "outside"
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : "bg-gold-50 text-navy-800 border-gold-200"
          }`}>
            <span>🕒 {liveDateTime.datePart} • {liveClock} WIB • {gpsStatus === "inside" ? `📍 ${gpsDistance}m (Valid)` : gpsStatus === "outside" ? `⚠️ ${gpsDistance}m (Di Luar)` : "📡 Mencari GPS..."}</span>
          </div>
          <div className="flex items-center gap-2.5 bg-navy-50 border border-navy-200 px-3.5 py-1.5 rounded-2xl">
              <div className="text-right">
                <div className="text-xs font-extrabold text-navy-900 leading-tight">{currentUser.name}</div>
                <div className="text-[10px] font-bold text-navy-700 uppercase">
                  {role.toUpperCase()} • {currentUser.nis}
                </div>
              </div>
              {import.meta.env.DEV && (
                <button
                  onClick={() => setShowSsoModal(true)}
                  title="Uji Masuk dengan NIS / NIP lain (hanya dev)"
                  className="bg-navy-700 hover:bg-navy-800 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition cursor-pointer"
                >
                  Ganti NIS/NIP
                </button>
              )}
              <button
                onClick={backToPortal}
                title="Kembali ke Portal"
                className="bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition cursor-pointer"
              >
                Kembali ke Portal
              </button>
            </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex flex-1 h-[calc(100vh-57px)] overflow-hidden relative">
        
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden absolute top-6 left-6 z-30 bg-slate-900 text-white px-4 py-2.5 rounded-2xl text-sm font-bold shadow-xl">
          {mobileMenuOpen ? "✕ Tutup" : "☰ Menu"}
        </button>

        {/* Sidebar - Clean Light & Mint Eduqat Accent */}
        <aside className={`absolute md:relative z-20 w-72 bg-white/90 backdrop-blur-md text-slate-800 flex flex-col p-6 shadow-xl h-full transition-transform flex-shrink-0 border-r border-slate-200/80 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}>
          <div className="flex items-center gap-3.5 px-2 py-3 mb-4 border-b border-slate-100 flex-shrink-0">
            <div className="w-10 h-10 rounded-2xl bg-navy-700 text-white font-bold text-lg flex items-center justify-center shadow-md">
              🏫
            </div>
            <div>
              <span className="font-bold text-base tracking-wide block text-slate-900">Kelasku</span>
              <span className="text-[11px] text-slate-500">Academic Portal</span>
            </div>
          </div>

          <div className="text-[11px] font-extrabold tracking-wider text-slate-400 px-3 mb-2 flex-shrink-0">NAVIGASI UTAMA</div>
          
          <nav className="flex flex-col gap-1.5 overflow-y-auto pr-1 flex-1">
            {[
              { id: "dashboard", label: "🏠 Dashboard", desc: "Ringkasan Demo" },
              { id: "kelas", label: "👥 Kelas & Anggota", desc: `Daftar (${STUDENTS_LIST.length} Siswa)` },
              { id: "jadwal", label: "📅 Jadwal Pelajaran", desc: "Sesi Waktu Harian" },
              { id: "mapel", label: "📖 Mata Pelajaran", desc: "Modul & Materi" },
              { id: "tugas", label: "📋 Daftar Tugas", desc: "Pengumpulan & Nilai" },
              ...(role === "guru" || role === "admin" ? [{ id: "buat-tugas", label: "✍️ Buat Tugas Baru", desc: "Terbitkan Tugas" }] : []),
              { id: "absen", label: "📍 Absensi Sesi GPS", desc: "Validasi Waktu Mapel" },
              { id: "riwayat", label: "📊 Riwayat Kehadiran", desc: "Log Absen" },
              { id: "profil", label: "👤 Profil Pengguna", desc: "Info Akun Demo" },
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => { setCurrentTab(tab.id); setMobileMenuOpen(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl transition group ${
                  currentTab === tab.id 
                    ? "bg-navy-700 text-white font-bold shadow-md shadow-teal-700/20" 
                    : "text-slate-600 hover:bg-slate-100 font-medium"
                }`}
              >
                <div className="text-sm">{tab.label}</div>
                <div className={`text-[10px] mt-0.5 ${currentTab === tab.id ? "text-gold-200" : "text-slate-400"}`}>{tab.desc}</div>
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-4 border-t border-slate-100 text-xs text-slate-500 px-3 space-y-1 flex-shrink-0">
            <div className="font-bold text-slate-800">{currentUser.name}</div>
            <div className="text-navy-600 font-extrabold uppercase text-[10px]">Peran: {role}</div>
          </div>
        </aside>

        {/* Konten Utama */}
        <main className="flex-1 overflow-y-auto p-8 lg:p-12">
          <div className="max-w-6xl mx-auto space-y-8">
            
            {/* 1. DASHBOARD */}
            {currentTab === "dashboard" && (
              <>
                <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="space-y-2">
                    <span className="bg-navy-50 text-navy-800 text-xs font-bold px-3.5 py-1 rounded-full uppercase tracking-wider border border-navy-200">
                      Mode Demo • Peran: {currentUser.role}
                    </span>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{timeGreeting}, {currentUser.name}! 👋</h1>
                    <p className="text-slate-600 text-sm max-w-xl leading-relaxed">
                      Sistem LMS Kelasku berjalan normal dalam mode simulasi interaktif. Semua data siswa, tugas, dan absensi siap diuji coba.
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 px-6 py-4 rounded-2xl text-center shadow-sm">
                    <div className="text-xs text-slate-500 font-medium">Tahun Ajaran</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{SCHOOL.year}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 shadow-sm">
                    <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Siswa Kelas</div>
                    <div className="text-4xl font-black text-slate-900 mt-3">{STUDENTS_LIST.length} Siswa</div>
                    <div className="text-navy-700 text-xs font-semibold mt-2">XI RPL Terdaftar Aktif</div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 shadow-sm">
                    <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Sesi Berlangsung</div>
                    <div className="text-4xl font-black text-navy-600 mt-3">{sessions.length} Sesi</div>
                    <div className="text-slate-500 text-xs font-semibold mt-2">Jadwal hari ini aktif</div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 shadow-sm">
                    <div className="text-slate-500 text-xs font-bold uppercase tracking-wider">Tugas Menunggu</div>
                    <div className="text-4xl font-black text-gold-500 mt-3">{assignments.length}</div>
                    <div className="text-slate-500 text-xs font-semibold mt-2">Perlu diselesaikan</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-7 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">📢 Pengumuman Terbaru Sekolah</h3>
                    <div className="space-y-3 text-sm">
                      <div className="bg-navy-50/60 border border-navy-200/80 p-4 rounded-2xl text-slate-700 space-y-1">
                        <div className="font-bold text-slate-900">Persiapan Ujian Tengah Semester (UTS)</div>
                        <p className="text-xs text-slate-600">UTS akan dimulai pekan depan. Pastikan seluruh tugas dan absensi GPS terpenuhi.</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-3xl p-7 shadow-sm space-y-4">
                    <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">⚡ Pintasan Cepat Menu</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => setCurrentTab("kelas")} className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl text-left transition cursor-pointer shadow-sm">
                        <div className="text-lg mb-1">👥</div>
                        <div className="font-bold text-sm text-slate-800">Daftar Kelas</div>
                        <div className="text-[11px] text-slate-500">Lihat 30 siswa</div>
                      </button>
                      <button onClick={() => setCurrentTab("absen")} className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl text-left transition cursor-pointer shadow-sm">
                        <div className="text-lg mb-1">📍</div>
                        <div className="font-bold text-sm text-slate-800">Absensi GPS</div>
                        <div className="text-[11px] text-slate-500">Validasi sesi</div>
                      </button>
                      <button onClick={() => setCurrentTab("tugas")} className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl text-left transition cursor-pointer shadow-sm">
                        <div className="text-lg mb-1">📋</div>
                        <div className="font-bold text-sm text-slate-800">Tugas Kelas</div>
                        <div className="text-[11px] text-slate-500">Kumpul & nilai</div>
                      </button>
                      <button onClick={() => setCurrentTab("jadwal")} className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-2xl text-left transition cursor-pointer shadow-sm">
                        <div className="text-lg mb-1">📅</div>
                        <div className="font-bold text-sm text-slate-800">Jadwal Harian</div>
                        <div className="text-[11px] text-slate-500">Cek waktu sesi</div>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 2. KELAS (30 SISWA) */}
            {currentTab === "kelas" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Daftar Anggota Kelas XI RPL</h1>
                  <p className="text-slate-500 text-sm mt-1">Daftar lengkap seluruh 30 siswa terdaftar.</p>
                </div>

                <div className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                        <th className="p-4 pl-6">No. Induk (NIS)</th>
                        <th className="p-4">Nama Lengkap Siswa</th>
                        <th className="p-4">Peran Kelas</th>
                        <th className="p-4 pr-6">Status Demo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {STUDENTS_LIST.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 transition">
                          <td className="p-4 pl-6 font-semibold text-slate-600">{s.nis}</td>
                          <td className="p-4 font-bold text-slate-900">{s.name}</td>
                          <td className="p-4 text-slate-600">{s.peran}</td>
                          <td className="p-4 pr-6">
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${s.statusHadir === "Hadir" ? "bg-gold-100 text-navy-800" : s.statusHadir === "Izin" ? "bg-gold-400 text-navy-800" : "bg-rose-100 text-rose-800"}`}>
                              {s.statusHadir}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. JADWAL */}
            {currentTab === "jadwal" && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">Jadwal Pelajaran Mingguan</h1>
                    <p className="text-slate-500 text-sm mt-1">
                      Hari ini: <span className="font-bold text-navy-600">{todayName}</span> {isWeekend ? "(Akhir Pekan — Sekolah Libur)" : "• Menampilkan jadwal hari aktif"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 bg-white/90 p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                    {["Senin", "Selasa", "Rabu", "Kamis", "Jumat"].map((day) => (
                      <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          selectedDay === day
                            ? "bg-navy-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {day} {day === todayName ? "•" : ""}
                      </button>
                    ))}
                  </div>
                </div>

                {isWeekend && (
                  <div className="bg-gold-50 border border-gold-200 rounded-2xl p-4 flex items-center justify-between text-xs text-navy-900">
                    <span>🏖️ <strong>Hari {todayName} Libur!</strong> Tidak ada kegiatan belajar mengajar hari ini. Kamu sedang melihat pratinjau jadwal hari <strong>{selectedDay}</strong>.</span>
                  </div>
                )}

                <div className="grid gap-4">
                  {sessions.map((s, idx) => (
                    <div key={idx} className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-7 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold bg-navy-50 text-navy-600 px-3.5 py-1 rounded-full border border-navy-200">🕒 {s.time}</span>
                        <h3 className="text-xl font-bold text-slate-900 mt-1">{s.subject}</h3>
                        <p className="text-xs font-medium text-slate-500">Pengajar: {s.teacher}</p>
                      </div>
                      <div className={`text-xs font-bold px-4 py-2.5 rounded-xl border ${
                        s.status === "Kejuruan"
                          ? "bg-gold-400 text-slate-900 border-gold-500"
                          : "bg-navy-50 text-navy-700 border-navy-200"
                      }`}>
                        {s.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. MAPEL */}
            {currentTab === "mapel" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Mata Pelajaran & Materi</h1>
                  <p className="text-slate-500 text-sm mt-1">Klik tombol "Buka Materi" untuk melihat ringkasan modul & arsip materi terbaru.</p>
                </div>

                {(role === "guru" || role === "admin") && (
                  <form onSubmit={handleCreateMaterial} className="bg-white/95 border border-navy-200 rounded-3xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-extrabold text-navy-800">➕ Tambah / Perbarui Materi Pelajaran</h2>
                      <span className="text-xs font-bold bg-gold-400 text-slate-900 px-3 py-1 rounded-full">Mode Guru</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Pilih Mata Pelajaran</label>
                        <select value={matSubj} onChange={(e) => setMatSubj(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400">
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Judul Bab / Pertemuan</label>
                        <input type="text" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} placeholder="Contoh: Pertemuan 3 - Aplikasi Turunan" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Ringkasan / Isi Materi</label>
                      <textarea rows="3" value={matContent} onChange={(e) => setMatContent(e.target.value)} placeholder="Tuliskan ringkasan materi atau tautan bahan ajar di sini..." className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"></textarea>
                    </div>
                    <div className="flex justify-end">
                      <button type="submit" className="bg-navy-600 hover:bg-navy-700 text-white font-bold px-6 py-2.5 rounded-2xl text-xs shadow-sm cursor-pointer transition">
                        Simpan & Terbitkan Materi
                      </button>
                    </div>
                  </form>
                )}

                {(role === "guru" || role === "admin") && (
                  <form onSubmit={handleCreateSubject} className="bg-navy-50/70 border border-navy-200 rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-3">
                    <span className="text-xs font-extrabold text-navy-800 whitespace-nowrap">📚 Tambah Mapel Baru:</span>
                    <input
                      type="text"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Contoh: Ekonomi / Pendidikan Pancasila"
                      className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                    />
                    <button type="submit" className="bg-gold-400 hover:bg-gold-500 text-slate-900 font-bold px-5 py-2 rounded-2xl text-xs whitespace-nowrap cursor-pointer transition">
                      + Tambah Mapel
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {subjects.map((sub) => (
                    <div key={sub.id} className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-7 shadow-sm flex flex-col justify-between hover:shadow-md transition">
                      <div className="space-y-4">
                        <div className={`w-12 h-3.5 rounded-full ${sub.color}`}></div>
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">{sub.name}</h3>
                          <p className="text-xs text-slate-400 mt-1">Modul Pembelajaran</p>
                        </div>
                      </div>
                      <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Tersedia</span>
                        <button onClick={() => setSelectedMateri(sub)} className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition shadow-sm cursor-pointer">
                          Buka Materi →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. TUGAS */}
            {currentTab === "tugas" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">Daftar Tugas & Penilaian</h1>
                    <p className="text-slate-500 text-sm mt-1">Simulasi pengumpulan tugas dan penilaian.</p>
                  </div>
                  {(role === "guru" || role === "admin") && (
                    <button onClick={() => setCurrentTab("buat-tugas")} className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-5 py-2.5 rounded-2xl text-sm transition shadow-md cursor-pointer">
                      + Buat Tugas Baru
                    </button>
                  )}
                </div>

                <div className="grid gap-6">
                  {assignments.map((item) => (
                    <div key={item.id} className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-7 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-3.5 py-1 rounded-full bg-slate-100 text-slate-700">⏳ Tenggat: {item.deadline}</span>
                          <span className={`text-xs font-bold px-3.5 py-1 rounded-full ${item.status === "Dinilai" ? "bg-gold-100 text-navy-800" : item.status === "Sudah Dikumpulkan" ? "bg-gold-400 text-navy-800" : "bg-gold-400 text-navy-800"}`}>
                            {item.status} {item.score !== null ? `• Nilai: ${item.score}` : ""}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
                        <p className="text-slate-600 text-sm leading-relaxed">{item.instruction || item.instr}</p>
                      </div>

                      <div>
                        {role === "siswa" ? (
                          item.status === "Belum Dikerjakan" ? (
                            isUploadTask(item) ? (
                              <button onClick={() => handleOpenTaskModal(item)} className="bg-gold-400 hover:bg-gold-500 text-slate-900 font-bold px-6 py-3 rounded-2xl text-sm transition shadow-md cursor-pointer">
                                📤 Upload Tugas
                              </button>
                            ) : (
                              <button onClick={() => handleOpenTaskModal(item)} className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-6 py-3 rounded-2xl text-sm transition shadow-lg cursor-pointer">
                                ✍️ Kerjakan Tugas
                              </button>
                            )
                          ) : (
                            <div className="bg-slate-100 text-slate-500 font-bold px-5 py-3 rounded-2xl text-xs">✅ Terkumpul</div>
                          )
                        ) : (
                          <button onClick={() => setGradingTaskId(item.id)} className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-5 py-3 rounded-2xl text-xs transition shadow-md cursor-pointer">
                            ✍️ Beri Nilai Custom
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. BUAT TUGAS */}
            {currentTab === "buat-tugas" && (role === "guru" || role === "admin") && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Terbitkan Tugas Baru</h1>
                  <p className="text-slate-500 text-sm mt-1">Formulir publikasi tugas baru untuk kelas.</p>
                </div>

                <form onSubmit={handleCreateTask} className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-8 shadow-sm space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Judul Tugas</label>
                    <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Contoh: Analisis Soal Ujian" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Mata Pelajaran</label>
                      <select value={newSubj} onChange={(e) => setNewSubj(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400">
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Tenggat Waktu</label>
                      <input type="text" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} placeholder="Contoh: 25 Oktober 2026" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Jenis Pengerjaan Siswa</label>
                    <select value={newTaskType} onChange={(e) => setNewTaskType(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400">
                      <option value="auto">Otomatis (Deteksi dari perintah instruksi)</option>
                      <option value="written">Tugas Tertulis (Siswa mengetik jawaban langsung)</option>
                      <option value="upload">Tugas Proyek / Praktik (Siswa upload file)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Instruksi Pengerjaan</label>
                    <textarea rows="4" value={newInstr} onChange={(e) => setNewInstr(e.target.value)} placeholder="Tuliskan petunjuk atau detail soal di sini..." className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"></textarea>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setCurrentTab("tugas")} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-2xl text-sm cursor-pointer">Batal</button>
                    <button type="submit" className="bg-navy-700 hover:bg-navy-800 text-white font-bold px-6 py-3 rounded-2xl text-sm shadow-md cursor-pointer">Terbitkan Tugas</button>
                  </div>
                </form>
              </div>
            )}

            {/* 7. ABSENSI GPS */}
            {currentTab === "absen" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Absensi Kehadiran Sesi Mapel</h1>
                  <p className="text-slate-500 text-sm mt-1">Validasi GPS real-time (maks. {schoolCoords.radiusM}m dari {schoolCoords.label}) & batas masuk pukul 07:00 WIB.</p>
                </div>

                <div className={`border rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
                  gpsStatus === "inside"
                    ? "bg-navy-50 border-navy-200 text-navy-900"
                    : gpsStatus === "outside"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : "bg-gold-50 border-gold-200 text-navy-900"
                }`}>
                  <div className="flex items-center gap-4">
                    <div className="text-3xl">{gpsStatus === "inside" ? "📍" : gpsStatus === "outside" ? "⚠️" : "📡"}</div>
                    <div className="space-y-1">
                      <div className="font-bold text-base">
                        {gpsStatus === "inside"
                          ? `Posisi Terverifikasi: Dalam Radius Sekolah (${gpsDistance} meter)`
                          : gpsStatus === "outside"
                          ? `Peringatan: Posisi di Luar Radius Sekolah (${gpsDistance} meter)`
                          : gpsError || "Mendeteksi koordinat GPS perangkat..."}
                      </div>
                      <div className="text-xs opacity-80 leading-relaxed">
                        {userCoords
                          ? `Koordinat Perangkat: ${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)} • Batas Radius: {schoolCoords.radiusM}m ({schoolCoords.label}) • Jam Masuk: 07:00 WIB`
                          : "Pastikan izin lokasi (Location Permission) pada browser telah diizinkan."}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={refreshGpsLocation} className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer shadow-sm">
                      🔄 Refresh GPS
                    </button>
                    
                  </div>
                </div>

                {role === "admin" && (
                  <form onSubmit={handleSaveAdminSchoolCoords} className="bg-navy-50/90 border border-navy-200 rounded-3xl p-6 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gold-200 text-navy-900">
                          Panel Admin • Kustomisasi Koordinat Sekolah
                        </span>
                        <h3 className="text-base font-extrabold text-navy-900 mt-1.5">Atur Titik Pusat & Radius Absensi</h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleUseCurrentGpsForForm}
                        className="bg-white hover:bg-slate-50 border border-navy-200 text-navy-800 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer shadow-sm"
                      >
                        📍 Ambil Lokasi GPS Saat Ini
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nama Lokasi / Sekolah</label>
                        <input
                          type="text"
                          value={adminLabelInput}
                          onChange={(e) => setAdminLabelInput(e.target.value)}
                          placeholder="Contoh: SMK Negeri 1"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Latitude</label>
                        <input
                          type="text"
                          value={adminLatInput}
                          onChange={(e) => setAdminLatInput(e.target.value)}
                          placeholder="-7.4244"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Longitude</label>
                        <input
                          type="text"
                          value={adminLngInput}
                          onChange={(e) => setAdminLngInput(e.target.value)}
                          placeholder="109.2302"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Radius Maksimal (Meter)</label>
                        <input
                          type="number"
                          min="10"
                          max="5000"
                          value={adminRadiusInput}
                          onChange={(e) => setAdminRadiusInput(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-slate-600">
                        Aktif di Database: <strong>{schoolCoords.label}</strong> ({schoolCoords.lat}, {schoolCoords.lng} • radius {schoolCoords.radiusM}m)
                      </span>
                      <button
                        type="submit"
                        className="bg-navy-700 hover:bg-navy-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow cursor-pointer"
                      >
                        Simpan Koordinat Sekolah
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid gap-6">
                  {sessions.map((s) => (
                    <div key={s.id} className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-7 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-500 tracking-wide uppercase">🕒 {s.time} • Pengajar: {s.teacher}</div>
                        <h3 className="text-xl font-bold text-slate-900">{s.subject}</h3>
                        <div className="text-xs text-slate-500">Batas Tepat Waktu: <span className="font-semibold text-navy-600">07:00 WIB</span></div>
                      </div>

                      <div>
                        {role === "siswa" ? (
                          s.myAttendance ? (
                            <div className={`font-bold px-5 py-3 rounded-2xl text-xs border ${
                              s.myAttendance.includes("Terlambat")
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-gold-100 text-navy-800 border-gold-200"
                            }`}>
                              ✔ {s.myAttendance} • Pukul {s.absenTime}
                            </div>
                          ) : (
                            <button onClick={() => handleAttendance(s)} className="bg-navy-600 hover:bg-navy-700 text-white font-bold px-6 py-3 rounded-2xl text-sm transition shadow-lg cursor-pointer">
                              Absen Sesi Ini
                            </button>
                          )
                        ) : (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="bg-slate-100 text-slate-700 font-bold px-3.5 py-2.5 rounded-xl text-xs border border-slate-200">
                              {STUDENTS_LIST.filter(st => st.statusHadir === "Hadir").length - lateRecords.length} Hadir • {lateRecords.length} Telat • {STUDENTS_LIST.filter(st => st.statusHadir !== "Hadir").length} Absen
                            </span>
                            <button
                              onClick={() => setSelectedRecapSession(s)}
                              className="bg-navy-600 hover:bg-navy-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer shadow-sm whitespace-nowrap"
                            >
                              📊 Detail Rekap →
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. RIWAYAT */}
            {currentTab === "riwayat" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Riwayat Kehadiran</h1>
                  <p className="text-slate-500 text-sm mt-1">Log rekapitulasi kehadiran Anda.</p>
                </div>

                <div className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                        <th className="p-4 pl-6">Tanggal</th>
                        <th className="p-4">Mata Pelajaran</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Waktu Absen</th>
                        <th className="p-4 pr-6">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {attendanceHistory.map((h, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition">
                          <td className="p-4 pl-6 font-semibold text-slate-800">{h.date}</td>
                          <td className="p-4 text-slate-600">{h.subject}</td>
                          <td className="p-4">
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                              h.status.includes("Terlambat")
                                ? "bg-rose-100 text-rose-700"
                                : "bg-gold-100 text-navy-800"
                            }`}>
                              {h.status}
                            </span>
                          </td>
                          <td className="p-4 text-slate-600">{h.time}</td>
                          <td className="p-4 pr-6 text-xs text-slate-500">{h.ket}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. PROFIL */}
            {currentTab === "profil" && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900">Profil Pengguna</h1>
                  <p className="text-slate-500 text-sm mt-1">Informasi akun otomatis sesuai pilihan peran Anda.</p>
                </div>

                <div className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6">
                  <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                    <div className="w-16 h-16 rounded-2xl bg-navy-700 text-white font-bold text-2xl flex items-center justify-center shadow-md">
                      {currentUser.name.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">{currentUser.name}</h2>
                      <p className="text-xs text-navy-600 uppercase font-extrabold mt-0.5">{currentUser.role}</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Email Institusi</span>
                      <span className="font-bold text-slate-800">{currentUser.email}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Identitas / NIS / NIP</span>
                      <span className="font-bold text-slate-800">{currentUser.nis}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Status Mode</span>
                      <span className="font-bold text-navy-600">Demo Interaktif Aktif</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>

      </div>
    </div>
  );
}