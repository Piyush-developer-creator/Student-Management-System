const STORAGE_KEY = "studentManagementStudents";
const LOGIN_KEY = "studentManagementLoggedIn";
let pendingPhotoData = "";

const sampleStudents = [
  {id:"STU001",name:"Rahul Sharma",gender:"Male",age:"20",email:"rahul@example.com",mobile:"9876543210",course:"BCA",semester:"2nd Semester",total:600,obtained:486},
  {id:"STU002",name:"Priya Singh",gender:"Female",age:"19",email:"priya@example.com",mobile:"9876543211",course:"BCA",semester:"2nd Semester",total:500,obtained:425}
];

function getStudents(){
  const data = localStorage.getItem(STORAGE_KEY);
  if(data === null){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleStudents));
    return sampleStudents;
  }
  try { return JSON.parse(data) || []; } catch(e) { return []; }
}
function saveStudents(data){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function percentage(s){ return s.total > 0 ? (s.obtained / s.total) * 100 : 0; }
function grade(p){
  if(p >= 90) return "A+";
  if(p >= 80) return "A";
  if(p >= 70) return "B+";
  if(p >= 60) return "B";
  if(p >= 50) return "C";
  if(p >= 40) return "D";
  return "F";
}
function status(p){ return p >= 40 ? "Pass" : "Fail"; }
function escapeHTML(value){
  return String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}

document.addEventListener("DOMContentLoaded", () => {
  if(document.getElementById("loginForm")) initLogin();
  if(document.getElementById("studentForm")) initApp();
});

function initLogin(){
  const form = document.getElementById("loginForm");
  const password = document.getElementById("password");
  document.getElementById("togglePassword").addEventListener("click", e => {
    const isPass = password.type === "password";
    password.type = isPass ? "text" : "password";
    e.target.textContent = isPass ? "Hide" : "Show";
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const user = document.getElementById("username").value.trim();
    const pass = password.value;
    const error = document.getElementById("loginError");
    if(user === "Admin" && pass === "pass123"){
      localStorage.setItem(LOGIN_KEY, "true");
      window.location.href = "index.html";
    }else{
      error.textContent = "Invalid username or password.";
    }
  });
}

function initApp(){
  if(localStorage.getItem(LOGIN_KEY) !== "true"){
    window.location.href = "login.html";
    return;
  }

  const sections = document.querySelectorAll(".section");
  const navButtons = document.querySelectorAll(".nav-btn");
  const title = document.getElementById("pageTitle");

  function showSection(id){
    sections.forEach(s => s.classList.toggle("active", s.id === id));
    navButtons.forEach(b => b.classList.toggle("active", b.dataset.section === id));
    const names = {dashboard:"Dashboard",students:"Students",addStudent:"Add Student",idCard:"Student ID Card"};
    title.textContent = names[id] || "Dashboard";
    if(id === "dashboard") updateDashboard();
    if(id === "students") renderStudents();
    window.scrollTo({top:0,behavior:"smooth"});
  }

  navButtons.forEach(btn => btn.addEventListener("click", () => showSection(btn.dataset.section)));
  document.getElementById("headerAddBtn").addEventListener("click", () => { resetForm(); showSection("addStudent"); });
  document.getElementById("studentsAddBtn").addEventListener("click", () => { resetForm(); showSection("addStudent"); });
  document.getElementById("viewAllBtn").addEventListener("click", () => showSection("students"));
  document.getElementById("cancelBtn").addEventListener("click", () => showSection("students"));
  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(LOGIN_KEY);
    window.location.href = "login.html";
  });

  document.getElementById("searchInput").addEventListener("input", renderStudents);
  document.getElementById("statusFilter").addEventListener("change", renderStudents);
  document.getElementById("genderFilter").addEventListener("change", renderStudents);
  document.getElementById("studentForm").addEventListener("submit", handleStudentSubmit);
  document.getElementById("resetBtn").addEventListener("click", () => setTimeout(() => {
    clearFormMessage();
    pendingPhotoData = "";
    document.getElementById("photoPreview").style.display = "none";
  }, 0));

  document.getElementById("studentPhoto").addEventListener("change", handlePhotoUpload);
  document.getElementById("idBackBtn").addEventListener("click", () => document.querySelector('[data-section="students"]').click());
  document.getElementById("printIdBtn").addEventListener("click", () => window.print());

  updateDashboard();
}

function updateDashboard(){
  const students = getStudents();
  const percentages = students.map(percentage);
  const avg = percentages.length ? percentages.reduce((a,b)=>a+b,0)/percentages.length : 0;
  const passed = students.filter(s => status(percentage(s)) === "Pass").length;
  const failed = students.length - passed;

  document.getElementById("totalStudents").textContent = students.length;
  document.getElementById("maleStudents").textContent = students.filter(s=>s.gender==="Male").length;
  document.getElementById("femaleStudents").textContent = students.filter(s=>s.gender==="Female").length;
  document.getElementById("avgPercentage").textContent = avg.toFixed(2) + "%";
  document.getElementById("passedStudents").textContent = passed;
  document.getElementById("failedStudents").textContent = failed;
  document.getElementById("highestPercentage").textContent = (percentages.length ? Math.max(...percentages) : 0).toFixed(2) + "%";
  document.getElementById("lowestPercentage").textContent = (percentages.length ? Math.min(...percentages) : 0).toFixed(2) + "%";

  const recent = students.slice(-5).reverse();
  document.getElementById("recentTable").innerHTML = recent.length ? recent.map(studentRowSimple).join("") :
    `<tr><td colspan="7" class="empty" style="display:table-cell">No students found.</td></tr>`;
}

function studentRowSimple(s){
  const p = percentage(s), st = status(p);
  return `<tr>
    <td>${escapeHTML(s.id)}</td><td>${escapeHTML(s.name)}</td><td>${escapeHTML(s.course)}</td>
    <td>${s.obtained} / ${s.total}</td><td>${p.toFixed(2)}%</td><td class="grade">${grade(p)}</td>
    <td><span class="badge ${st==="Pass"?"pass":"fail"}">${st}</span></td>
  </tr>`;
}

function renderStudents(){
  const students = getStudents();
  const search = document.getElementById("searchInput").value.toLowerCase().trim();
  const sf = document.getElementById("statusFilter").value;
  const gf = document.getElementById("genderFilter").value;

  const filtered = students.filter(s => {
    const p = percentage(s);
    const text = [s.id,s.name,s.email,s.course,s.mobile,s.semester].join(" ").toLowerCase();
    return (!search || text.includes(search)) &&
           (sf==="all" || status(p)===sf) &&
           (gf==="all" || s.gender===gf);
  });

  const tbody = document.getElementById("studentTable");
  const empty = document.getElementById("emptyState");
  empty.style.display = filtered.length ? "none" : "block";
  tbody.innerHTML = filtered.map(studentRow).join("");
}

function studentRow(s){
  const p = percentage(s), st = status(p);
  return `<tr>
    <td>${escapeHTML(s.id)}</td><td>${escapeHTML(s.name)}</td><td>${escapeHTML(s.gender)}</td>
    <td>${escapeHTML(s.course)}</td><td>${s.obtained} / ${s.total}</td><td>${p.toFixed(2)}%</td>
    <td class="grade">${grade(p)}</td><td><span class="badge ${st==="Pass"?"pass":"fail"}">${st}</span></td>
    <td class="actions">
      <button class="action-btn edit" onclick="editStudent('${encodeURIComponent(s.id)}')">Edit</button>
      <button class="action-btn delete" onclick="deleteStudent('${encodeURIComponent(s.id)}')">Delete</button>
      <button class="action-btn print" onclick="printStudent('${encodeURIComponent(s.id)}')">Print</button>
    </td>
  </tr>`;
}

function handleStudentSubmit(e){
  e.preventDefault();
  const editId = document.getElementById("editId").value;
  const id = document.getElementById("studentId").value.trim();
  const name = document.getElementById("studentName").value.trim();
  const gender = document.getElementById("studentGender").value;
  const total = Number(document.getElementById("totalMarks").value);
  const obtained = Number(document.getElementById("obtainedMarks").value);
  const message = document.getElementById("formMessage");

  if(!id || !name || !gender || !total || obtained < 0){
    showFormMessage("Please fill all required fields correctly.", "error"); return;
  }
  if(obtained > total){
    showFormMessage("Obtained marks cannot be greater than total marks.", "error"); return;
  }

  const students = getStudents();
  const student = {
    id,name,gender,
    photo: pendingPhotoData || (editId ? (getStudents().find(x=>x.id===editId)?.photo || "") : ""),
    age:document.getElementById("studentAge").value.trim(),
    email:document.getElementById("studentEmail").value.trim(),
    mobile:document.getElementById("studentMobile").value.trim(),
    course:document.getElementById("studentCourse").value.trim(),
    semester:document.getElementById("studentSemester").value,
    total,obtained
  };

  if(editId){
    const index = students.findIndex(s => s.id === editId);
    if(index === -1){ showFormMessage("Student not found.", "error"); return; }
    if(id !== editId && students.some(s=>s.id.toLowerCase()===id.toLowerCase())){
      showFormMessage("Student ID already exists.", "error"); return;
    }
    students[index] = student;
    showFormMessage("Student updated successfully.", "success");
  }else{
    if(students.some(s=>s.id.toLowerCase()===id.toLowerCase())){
      showFormMessage("Student ID already exists.", "error"); return;
    }
    students.push(student);
    showFormMessage("Student added successfully.", "success");
  }

  saveStudents(students);
  updateDashboard();
  setTimeout(() => {
    resetForm();
    document.querySelector('[data-section="students"]').click();
  }, 500);
}

function editStudent(encodedId){
  const id = decodeURIComponent(encodedId);
  const s = getStudents().find(x=>x.id===id);
  if(!s) return;
  pendingPhotoData = s.photo || "";
  const preview = document.getElementById("photoPreview");
  if(s.photo){ preview.src=s.photo; preview.style.display="block"; } else { preview.style.display="none"; }
  document.getElementById("editId").value=s.id;
  document.getElementById("studentId").value=s.id;
  document.getElementById("studentName").value=s.name;
  document.getElementById("studentGender").value=s.gender;
  document.getElementById("studentAge").value=s.age || "";
  document.getElementById("studentEmail").value=s.email || "";
  document.getElementById("studentMobile").value=s.mobile || "";
  document.getElementById("studentCourse").value=s.course || "";
  document.getElementById("studentSemester").value=s.semester || "";
  document.getElementById("totalMarks").value=s.total;
  document.getElementById("obtainedMarks").value=s.obtained;
  document.getElementById("formTitle").textContent="Edit Student";
  document.querySelector('[data-section="addStudent"]').click();
}

function deleteStudent(encodedId){
  const id = decodeURIComponent(encodedId);
  const s = getStudents().find(x=>x.id===id);
  if(!s) return;
  if(!confirm(`Delete ${s.name}?`)) return;
  saveStudents(getStudents().filter(x=>x.id!==id));
  renderStudents();
  updateDashboard();
}

function printStudent(encodedId){
  const id = decodeURIComponent(encodedId);
  const s = getStudents().find(x=>x.id===id);
  if(!s) return;
  const p=percentage(s), st=status(p);
  const win=window.open("","_blank","width=800,height=650");
  win.document.write(`<html><head><title>Student Details - ${escapeHTML(s.name)}</title>
  <style>body{font-family:Arial;padding:35px;color:#172033}h1{text-align:center}table{width:100%;border-collapse:collapse;margin-top:25px}td{padding:12px;border:1px solid #ddd}td:first-child{font-weight:bold;background:#f5f7fb;width:35%}.status{font-weight:bold;color:${st==="Pass"?"green":"red"}}</style>
  </head><body><h1>Student Details</h1>
  <div style="text-align:center"><img src="${s.photo || defaultAvatar(s.name)}" style="width:110px;height:110px;border-radius:50%;object-fit:cover;border:4px solid #e5e7eb"></div>
  <table>
  <tr><td>Student ID</td><td>${escapeHTML(s.id)}</td></tr>
  <tr><td>Name</td><td>${escapeHTML(s.name)}</td></tr><tr><td>Gender</td><td>${escapeHTML(s.gender)}</td></tr>
  <tr><td>Age</td><td>${escapeHTML(s.age||"-")}</td></tr><tr><td>Email</td><td>${escapeHTML(s.email||"-")}</td></tr>
  <tr><td>Mobile</td><td>${escapeHTML(s.mobile||"-")}</td></tr><tr><td>Course</td><td>${escapeHTML(s.course)}</td></tr>
  <tr><td>Semester</td><td>${escapeHTML(s.semester||"-")}</td></tr><tr><td>Marks</td><td>${s.obtained} / ${s.total}</td></tr>
  <tr><td>Percentage</td><td>${p.toFixed(2)}%</td></tr><tr><td>Grade</td><td>${grade(p)}</td></tr>
  <tr><td>Status</td><td class="status">${st}</td></tr></table><script>window.print();<\/script></body></html>`);
  win.document.close();
}


function handlePhotoUpload(e){
  const file = e.target.files && e.target.files[0];
  if(!file) return;
  if(file.size > 2 * 1024 * 1024){
    showFormMessage("Photo must be less than 2 MB.", "error");
    e.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pendingPhotoData = reader.result;
    const preview = document.getElementById("photoPreview");
    preview.src = pendingPhotoData;
    preview.style.display = "block";
    clearFormMessage();
  };
  reader.readAsDataURL(file);
}

function showIdCard(encodedId){
  const id = decodeURIComponent(encodedId);
  const s = getStudents().find(x=>x.id===id);
  if(!s) return;
  const p = percentage(s);
  const photo = s.photo || "";
  document.getElementById("cardPhoto").src = photo || defaultAvatar(s.name);
  document.getElementById("cardName").textContent = s.name;
  document.getElementById("cardId").textContent = s.id;
  document.getElementById("cardCourse").textContent = s.course || "-";
  document.getElementById("cardSemester").textContent = s.semester || "-";
  document.getElementById("cardGender").textContent = s.gender || "-";
  document.getElementById("cardMobile").textContent = s.mobile || "-";
  document.getElementById("cardEmail").textContent = s.email || "-";
  document.getElementById("cardGrade").textContent = `Grade: ${grade(p)} • ${p.toFixed(2)}%`;
  document.querySelector('[data-section="idCard"]').click();
}

function defaultAvatar(name){
  const initials = String(name || "S").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="100%" height="100%" fill="#eef2f7"/><text x="50%" y="54%" text-anchor="middle" font-family="Arial" font-size="55" font-weight="700" fill="#667085">${initials}</text></svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function resetForm(){
  const form=document.getElementById("studentForm");
  form.reset();
  pendingPhotoData = "";
  const preview = document.getElementById("photoPreview");
  if(preview){ preview.src=""; preview.style.display="none"; }
  document.getElementById("editId").value="";
  document.getElementById("formTitle").textContent="Add New Student";
  clearFormMessage();
}
function showFormMessage(text,type){const el=document.getElementById("formMessage");el.textContent=text;el.className="form-message "+type}
function clearFormMessage(){const el=document.getElementById("formMessage");el.textContent="";el.className="form-message"}
