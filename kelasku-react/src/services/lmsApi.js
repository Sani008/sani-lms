const API_ROOT = import.meta.env.VITE_API_BASE_URL || "/api";
const API_BASE_URL = `${API_ROOT}/lms`;
const AUTH_URL = `${API_ROOT}/auth`;

export const getAuthHeaders = () => {
  const token = localStorage.getItem("kelasku_jwt");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const loginByIdentifier = async (identifier) => {
  const res = await fetch(`${AUTH_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ identifier }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "NIS / NIP tidak ditemukan");
  if (data.accessToken) localStorage.setItem("kelasku_jwt", data.accessToken);
  if (data.user) localStorage.setItem("kelasku_user", JSON.stringify(data.user));
  return data;
};

export const loginByPortalToken = async (token) => {
  const res = await fetch(`${AUTH_URL}/portal-login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ token }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Login portal gagal");
  if (data.accessToken) localStorage.setItem("kelasku_jwt", data.accessToken);
  if (data.user) localStorage.setItem("kelasku_user", JSON.stringify(data.user));
  return data;
};

export const fetchCurrentSession = async () => {
  const res = await fetch(`${AUTH_URL}/me`, {
    credentials: "include",
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.user || null;
};

const KEJURUAN_KEYWORDS = [
  "akuntansi", "ekonomi bisnis", "kecantikan", "spa", "perawatan kulit",
  "kuliner", "pastry", "makanan", "tata hidang", "perkantoran", "korespondensi",
  "administrasi", "pemasaran", "digital marketing", "ritel", "penjualan",
  "pplg", "pemrograman", "basis data", "informatika", "tjkt", "jaringan"
];

export const lmsApi = {
  async getSchoolLocation() {
    const res = await fetch(`${API_BASE_URL}/school-location`, {
      credentials: "include",
      headers: { ...getAuthHeaders() },
    });
    if (!res.ok) throw new Error("Gagal memuat koordinat sekolah");
    return res.json();
  },

  async updateSchoolLocation(payload) {
    const res = await fetch(`${API_BASE_URL}/school-location`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Gagal menyimpan koordinat sekolah");
    return data;
  },

  async getClassmates() {
    const res = await fetch(`${API_BASE_URL}/classmates`, {
      credentials: "include",
      headers: { ...getAuthHeaders() },
    });
    if (!res.ok) throw new Error("Gagal memuat daftar anggota kelas");
    return res.json();
  },

  async getAttendances() {
    const res = await fetch(`${API_BASE_URL}/attendances`, { credentials: "include", headers: { ...getAuthHeaders() } });
    if (!res.ok) throw new Error("Gagal mengambil data absensi");
    return res.json();
  },

  async recordAttendance(payload) {
    const res = await fetch(`${API_BASE_URL}/attendances`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Gagal menyimpan absensi ke database");
    return res.json();
  },

  async getSubjects() {
    const res = await fetch(`${API_BASE_URL}/subjects`, { credentials: "include", headers: { ...getAuthHeaders() } });
    if (!res.ok) throw new Error("Gagal mengambil mata pelajaran");
    const data = await res.json();
    return data.map((s) => {
      const isKejuruan = KEJURUAN_KEYWORDS.some((kw) => s.name.toLowerCase().includes(kw));
      return {
        id: s.id,
        name: s.name,
        className: s.className,
        teacherId: s.teacherId,
        teacherName: s.teacherName || s.teacherId,
        isKejuruan,
        color: isKejuruan ? "bg-[#FFD93D]" : "bg-[#345BA8]",
        materi: `Modul Pembelajaran Semester Ganjil - ${s.name} (Kelas ${s.className}).`,
      };
    });
  },

  async createSubject({ name, className, teacherId }) {
    const res = await fetch(`${API_BASE_URL}/subjects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify({ name, className, teacherId }),
    });
    if (!res.ok) throw new Error("Gagal menambah mata pelajaran");
    return res.json();
  },

  async getMaterials() {
    const res = await fetch(`${API_BASE_URL}/materials`, { credentials: "include", headers: { ...getAuthHeaders() } });
    if (!res.ok) throw new Error("Gagal mengambil daftar materi");
    return res.json();
  },

  async createMaterial({ subjectId, title, content, uploadedBy }) {
    const res = await fetch(`${API_BASE_URL}/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify({ subjectId, title, content, uploadedBy }),
    });
    if (!res.ok) throw new Error("Gagal mengunggah materi");
    return res.json();
  },

  async getAssignments() {
    const res = await fetch(`${API_BASE_URL}/assignments`, { credentials: "include", headers: { ...getAuthHeaders() } });
    if (!res.ok) throw new Error("Gagal mengambil daftar tugas");
    const data = await res.json();

    return data.map((item) => {
      const latestSub = item.submissions && item.submissions.length > 0
        ? item.submissions[item.submissions.length - 1]
        : null;
      return {
        id: item.id,
        subj: item.subjectId,
        subjectName: item.subject?.name || "",
        className: item.subject?.className || "",
        title: item.title,
        instr: item.instruction,
        deadline: new Date(item.deadline).toLocaleDateString("id-ID", {
          day: "numeric", month: "long", year: "numeric"
        }),
        status: latestSub
          ? (latestSub.status === "GRADED" ? "Dinilai" : "Sudah Dikumpulkan")
          : "Belum Dikerjakan",
        score: latestSub ? latestSub.score : null,
        submissionId: latestSub ? latestSub.id : null,
      };
    });
  },

  async createAssignment({ subjectId, title, instruction, deadline, createdBy }) {
    const res = await fetch(`${API_BASE_URL}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify({
        subjectId,
        title,
        instruction,
        deadline: new Date(deadline).toISOString(),
        createdBy,
      }),
    });
    if (!res.ok) throw new Error("Gagal membuat tugas");
    return res.json();
  },

  async submitAssignment(assignmentId, studentId, answerText = "Dikumpulkan melalui LMS Kelasku") {
    const res = await fetch(`${API_BASE_URL}/assignments/${assignmentId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify({ studentId, answerText }),
    });
    if (!res.ok) throw new Error("Gagal mengumpulkan tugas");
    return res.json();
  },

  async gradeSubmission(submissionId, teacherId, score) {
    const res = await fetch(`${API_BASE_URL}/submissions/${submissionId}/grade`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      credentials: "include",
      body: JSON.stringify({ teacherId, score: Number(score) }),
    });
    if (!res.ok) throw new Error("Gagal menyimpan nilai");
    return res.json();
  },
};
