const fs = require('fs');
const path = require('path');

const outFile = path.join(__dirname, 'app.js');

const code = String.raw`// ======================= HELPERS =======================
const API = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
  ? "http://localhost:5000"
  : "https://backend-xi-seven-63.vercel.app";
function getToken() { return localStorage.getItem("token"); }
function authHeaders() { return { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() }; }
async function apiGet(p) { const r = await fetch(API + p, { headers: authHeaders() }); const d = await r.json(); if (!r.ok) throw new Error(d.error || "Request failed"); return d; }
async function apiPost(p, b) { const r = await fetch(API + p, { method: "POST", headers: authHeaders(), body: JSON.stringify(b) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || "Request failed"); return d; }
async function apiPut(p, b) { const r = await fetch(API + p, { method: "PUT", headers: authHeaders(), body: JSON.stringify(b) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || "Request failed"); return d; }

// ======================= LOGIN =======================
const loginForm = document.getElementById("loginForm");
if (loginForm) {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("verified") === "true") {
        Swal.fire({ icon: "success", title: "Email Verified", text: "You can now log in using your credentials." });
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    loginForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const role = document.getElementById("role").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        if (!role || !email || !password) { Swal.fire({ icon: "error", title: "Please fill all fields" }); return; }
        Swal.fire({ title: "Logging in...", allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        fetch(API + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })
        .then(r => r.json().then(d => ({ status: r.status, data: d })))
        .then(({ status, data }) => {
            if (status !== 200) throw new Error(data.error || "Login failed");
            if (data.user.role !== role) throw new Error("Access Denied: Account registered as '" + data.user.role + "', not '" + role + "'.");
            localStorage.setItem("token", data.token);
            localStorage.setItem("role", data.user.role);
            localStorage.setItem("username", data.user.username);
            Swal.fire({ icon: "success", title: "Login Successful" }).then(() => { window.location.href = "dashboard.html"; });
        })
        .catch(err => { Swal.fire({ icon: "error", title: "Login Failed", text: err.message }); });
    });
}

// ======================= SIGNUP =======================
const signupForm = document.getElementById("signupForm");
if (signupForm) {
    signupForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const role = document.getElementById("signupRole").value;
        const email = document.getElementById("signupEmail").value;
        const username = document.getElementById("signupUsername").value;
        const password = document.getElementById("signupPassword").value;
        if (!role || !email || !username || !password) { Swal.fire({ icon: "error", title: "Please fill all fields" }); return; }
        Swal.fire({ title: "Creating account...", allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        fetch(API + "/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role, email, username, password }) })
        .then(r => r.json().then(d => ({ status: r.status, data: d })))
        .then(({ status, data }) => {
            if (status !== 201) throw new Error(data.error || "Signup failed");
            let html = "A verification email has been sent to your email address.";
            if (data.previewUrl) html += '<br><br><a href="' + data.previewUrl + '" target="_blank" class="btn btn-sm btn-info mt-2">View Mock Email Inbox</a>';
            Swal.fire({ icon: "success", title: "Registration Successful", html, confirmButtonText: "Close" }).then(() => { window.location.href = "login.html"; });
        })
        .catch(err => { Swal.fire({ icon: "error", title: "Signup Failed", text: err.message }); });
    });
}

// ======================= FORGOT PASSWORD =======================
const forgotPasswordForm = document.getElementById("forgotPasswordForm");
if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const email = document.getElementById("forgotEmail").value;
        if (!email) { Swal.fire({ icon: "error", title: "Email is required" }); return; }
        Swal.fire({ title: "Processing request...", allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        fetch(API + "/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) })
        .then(r => r.json().then(d => ({ status: r.status, data: d })))
        .then(({ status, data }) => {
            if (status !== 200) throw new Error(data.error || "Request failed");
            let html = data.message;
            if (data.previewUrl) html += '<br><br><a href="' + data.previewUrl + '" target="_blank" class="btn btn-sm btn-info mt-2">View Mock Email Inbox</a>';
            Swal.fire({ icon: "success", title: "Reset Link Sent", html, confirmButtonText: "Close" });
        })
        .catch(err => { Swal.fire({ icon: "error", title: "Request Failed", text: err.message }); });
    });
}

// ======================= RESET PASSWORD =======================
const resetPasswordForm = document.getElementById("resetPasswordForm");
if (resetPasswordForm) {
    const urlParams = new URLSearchParams(window.location.search);
    const resetToken = urlParams.get("token");
    const rs = document.getElementById("resetSection");
    const es = document.getElementById("emailSection");
    if (!resetToken) { if (rs) rs.style.display = "none"; if (es) es.style.display = "block"; }
    else { if (rs) rs.style.display = "block"; if (es) es.style.display = "none"; }
    resetPasswordForm.addEventListener("submit", function(e) {
        e.preventDefault();
        const newPassword = document.getElementById("newPassword").value;
        if (!newPassword || !resetToken) { Swal.fire({ icon: "error", title: "Invalid reset link" }); return; }
        Swal.fire({ title: "Resetting password...", allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        fetch(API + "/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: resetToken, newPassword }) })
        .then(r => r.json().then(d => ({ status: r.status, data: d })))
        .then(({ status, data }) => {
            if (status !== 200) throw new Error(data.error || "Reset failed");
            Swal.fire({ icon: "success", title: "Password Reset Successful", text: "You can now log in with your new password." }).then(() => { window.location.href = "login.html"; });
        })
        .catch(err => { Swal.fire({ icon: "error", title: "Reset Failed", text: err.message }); });
    });
}

// ======================= AUTH HELPERS =======================
function isAdminUser() { return localStorage.getItem("role") === "admin"; }
function isApprovedRegistrar() { return localStorage.getItem("role") === "registrar"; }
function requireLogin() {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const username = localStorage.getItem("username");
    if (!token || !role || !username) {
        localStorage.clear();
        const path = window.location.pathname;
        if (!path.includes("login") && !path.includes("signup") && !path.includes("forgot-password")) {
            window.location.href = "login.html";
        }
        return false;
    }
    fetch(API + "/api/auth/verify-token", { headers: { "Authorization": "Bearer " + token } })
    .then(r => { if (!r.ok) { localStorage.clear(); window.location.href = "login.html"; } })
    .catch(err => { console.error("Token verification failed:", err); });
    return true;
}
function displayLoggedUser() {
    const u = document.getElementById("loggedUser");
    if (u) u.innerText = localStorage.getItem("username") || "";
    updateAdminBadge();
}
function canSubmitProperty() { return isAdminUser() || isApprovedRegistrar(); }
function canSubmitTransfer() { return isAdminUser() || ["registrar","owner"].includes(localStorage.getItem("role")); }
function canSubmitComplaint() { return !!localStorage.getItem("username"); }

// ======================= REGISTRAR SYSTEM =======================
function generateRequestId() { return "REG-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).substring(2,7).toUpperCase(); }

const registrarForm = document.getElementById("registrarForm");
if (registrarForm) {
    registrarForm.addEventListener("submit", async function(e) {
        e.preventDefault();
        const registrarName = document.getElementById("registrarName").value.trim();
        const registrarEmail = document.getElementById("registrarEmail").value.trim();
        const registrarLicense = document.getElementById("registrarLicense").value.trim();
        const registrarOrg = document.getElementById("registrarOrg").value.trim();
        const registrarAddress = document.getElementById("registrarAddress").value.trim();
        const submitButton = registrarForm.querySelector("button[type='submit']");
        if (!registrarName || !registrarEmail || !registrarLicense || !registrarOrg || !registrarAddress) {
            const m = !registrarName ? "Full Name" : !registrarEmail ? "Email Address" : !registrarLicense ? "License Number" : !registrarOrg ? "Organization" : "Address";
            Swal.fire({ icon: "error", title: "All fields are required", text: "Please complete the " + m + " field." });
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registrarEmail)) { Swal.fire({ icon: "error", title: "Invalid email address" }); return; }
        if (submitButton) { submitButton.disabled = true; submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Submitting...'; }
        const requestId = generateRequestId();
        try {
            await apiPost("/api/registrars", { requestId, name: registrarName, email: registrarEmail });
            await Swal.fire({ icon: "success", title: "Application Submitted", html: "Your request ID is:<br><strong>" + requestId + "</strong><br><br>Please save this ID for future reference.", confirmButtonText: "Okay" });
            addActivity("Registrar Application Submitted: " + requestId);
            registrarForm.reset();
            displayRegistrarStatus();
            displayAdminRegistrars();
        } catch (err) { Swal.fire({ icon: "error", title: "Submission Failed", text: err.message }); }
        finally { if (submitButton) { submitButton.disabled = false; submitButton.innerHTML = '<i class="bi bi-send"></i> Submit Application'; } }
    });
}

async function displayRegistrarStatus() {
    const container = document.getElementById("registrarStatusContainer");
    if (!container) return;
    try {
        const requests = await apiGet("/api/registrars");
        if (!requests.length) { container.innerHTML = '<p class="text-muted">No applications yet.</p>'; return; }
        container.innerHTML = '<table class="table table-bordered table-hover"><thead><tr><th>Request ID</th><th>Status</th><th>Date</th><th>Action</th></tr></thead><tbody>' +
            requests.map(req => '<tr><td><code>' + req.requestId + '</code></td><td>' +
                (req.status === "Approved" ? '<span class="badge bg-success">Approved</span>' : req.status === "Rejected" ? '<span class="badge bg-danger">Rejected</span>' : '<span class="badge bg-warning">Pending</span>') +
                '</td><td>' + new Date(req.createdDate).toLocaleDateString() + '</td><td><button class="btn btn-sm btn-info" onclick="viewRegistrarApplication(\'' + req.requestId + '\')">View</button></td></tr>').join("") +
            '</tbody></table>';
    } catch (err) { container.innerHTML = '<p class="text-danger">Error: ' + err.message + '</p>'; }
}

async function viewRegistrarApplication(requestId) {
    try {
        const requests = await apiGet("/api/registrars");
        const req = requests.find(r => r.requestId === requestId);
        if (!req) return;
        Swal.fire({ title: "Application: " + req.requestId, html: "<p><strong>Name:</strong> " + req.name + "</p><p><strong>Email:</strong> " + req.email + "</p><p><strong>Status:</strong> " + req.status + "</p><p><strong>Date:</strong> " + new Date(req.createdDate).toLocaleString() + "</p>" + (req.comments ? "<p><strong>Comments:</strong> " + req.comments + "</p>" : "") });
    } catch (err) { console.error("Error viewing application:", err); }
}

async function displayAdminRegistrars() {
    const adminSection = document.getElementById("adminRegistrarSection");
    if (!adminSection || !isAdminUser()) return;
    adminSection.style.display = "block";
    try {
        const requests = await apiGet("/api/registrars");
        displayRegistrarTable("pendingRegistrarsBody", requests.filter(r => r.status === "Pending"), true);
        displayRegistrarTable("approvedRegistrarsBody", requests.filter(r => r.status !== "Pending"), false);
    } catch (err) { console.error("Error loading admin registrars:", err); }
}

function displayRegistrarTable(tableBodyId, reqs, isPending) {
    const tbody = document.getElementById(tableBodyId);
    if (!tbody) return;
    tbody.innerHTML = reqs.map((req, i) => '<tr><td>' + (i+1) + '</td><td><code>' + req.requestId + '</code></td><td>' + req.name + '</td><td>' + req.email + '</td><td>' + req.appliedBy + '</td><td>' +
        (req.status === "Approved" ? '<span class="badge bg-success">Approved</span>' : req.status === "Rejected" ? '<span class="badge bg-danger">Rejected</span>' : '<span class="badge bg-warning">Pending</span>') +
        '</td><td>' + new Date(req.createdDate).toLocaleDateString() + '</td><td>' +
        (isPending ? '<button class="btn btn-success btn-sm me-1" onclick="approveRegistrar(\'' + req.requestId + '\')">Approve</button><button class="btn btn-danger btn-sm me-1" onclick="rejectRegistrar(\'' + req.requestId + '\')">Reject</button>' : '') +
        '<button class="btn btn-info btn-sm" onclick="viewRegistrarApplication(\'' + req.requestId + '\')">View</button></td></tr>').join("");
}

async function approveRegistrar(requestId) {
    if (!await confirmAction({ title: "Approve Registrar", text: "Approve request " + requestId + "?", confirmButtonText: "Approve" })) return;
    try {
        await apiPut("/api/registrars/" + requestId, { status: "Approved" });
        Swal.fire({ icon: "success", title: "Registrar Approved" });
        addActivity("Registrar Approved: " + requestId);
        displayAdminRegistrars();
    } catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}

function rejectRegistrar(requestId) {
    Swal.fire({ title: "Reject Application", input: "textarea", inputPlaceholder: "Enter rejection reason...", showCancelButton: true, confirmButtonText: "Reject", inputValidator: v => { if (!v) return "Please provide a rejection reason"; } })
    .then(async result => {
        if (result.isConfirmed) {
            try {
                await apiPut("/api/registrars/" + requestId, { status: "Rejected", comments: result.value });
                Swal.fire({ icon: "success", title: "Application Rejected" });
                addActivity("Registrar Rejected: " + requestId);
                displayAdminRegistrars(); displayRegistrarStatus();
            } catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
        }
    });
}

async function displayRegistrarProperties() {
    const propertiesSection = document.getElementById("adminPropertiesSection");
    if (!propertiesSection) return;
    propertiesSection.style.display = "block";
    try {
        const [allProperties, allRegistrars] = await Promise.all([apiGet("/api/properties"), apiGet("/api/registrars")]);
        const approvedRegistrars = allRegistrars.filter(r => r.status === "Approved");
        const filterSelect = document.getElementById("registrarPropertyFilter");
        if (filterSelect) {
            filterSelect.innerHTML = '<option value="">All Registrars</option>';
            approvedRegistrars.forEach(reg => { const o = document.createElement("option"); o.value = reg.requestId; o.text = reg.name + " (" + reg.requestId + ")"; filterSelect.appendChild(o); });
            filterSelect.addEventListener("change", () => { updatePropertyTable(allProperties, allRegistrars, filterSelect.value); });
        }
        updatePropertyTable(allProperties, allRegistrars, "");
    } catch (err) { console.error("Error loading registrar properties:", err); }
}

function updatePropertyTable(allProperties, allRegistrars, selectedRequestId) {
    const tbody = document.getElementById("registrarPropertiesBody");
    if (!tbody) return;
    const filtered = selectedRequestId ? allProperties.filter(p => p.registeredBy === selectedRequestId) : allProperties;
    tbody.innerHTML = filtered.map((prop, i) => '<tr><td>' + (i+1) + '</td><td>' + prop.propertyId + '</td><td>' + prop.ownerName + '</td><td>' + prop.location + '</td><td>' +
        (allRegistrars.find(r => r.requestId === prop.registeredBy) ? allRegistrars.find(r => r.requestId === prop.registeredBy).name : prop.registeredBy || "Unknown") +
        '</td><td>' + (prop.status === "Verified" ? '<span class="badge bg-success">Verified</span>' : prop.status === "Pending" ? '<span class="badge bg-warning">Pending</span>' : '<span class="badge bg-danger">Rejected</span>') +
        '</td><td>' + new Date(prop.createdDate).toLocaleDateString() + '</td><td><button class="btn btn-sm btn-info" onclick="viewPropertyById(\'' + prop.propertyId + '\')">View</button></td></tr>').join("");
}

// ======================= PAGE INIT =======================
const isAuthPage = loginForm || document.getElementById("signupForm") || document.getElementById("forgotPasswordForm") || document.getElementById("resetPasswordForm");
if (!isAuthPage) {
    requireLogin();
    displayLoggedUser();
    if (document.getElementById("registrarForm")) { displayRegistrarStatus(); setTimeout(displayAdminRegistrars, 500); }
    if (document.getElementById("propertyForm")) { setTimeout(updatePropertyFormAccess, 10); }
    if (document.getElementById("complaintForm")) { setTimeout(loadComplaintProperties, 10); }
    if (document.getElementById("transferForm")) { setTimeout(loadPropertyOptions, 10); }
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", function() {
        Swal.fire({ icon: "success", title: "Logged Out" }).then(() => { localStorage.clear(); window.location.href = "login.html"; });
    });
}

// ======================= PROPERTY SYSTEM =======================
const propertyForm = document.getElementById("propertyForm");
let properties = [];

async function loadProperties() {
    try {
        properties = await apiGet("/api/properties");
        displayProperties();
        displayRecentProperties();
        updateDashboardStats();
        loadPropertyOptions();
        loadComplaintProperties();
    } catch (err) { console.error("Error loading properties:", err); }
}

function displayRecentProperties() {
    const tbody = document.getElementById("recentPropertiesBody");
    if (!tbody) return;
    const recent = properties.slice(0, 5);
    if (!recent.length) { tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No properties yet</td></tr>'; return; }
    tbody.innerHTML = recent.map(p => {
        const badge = p.status === "Verified" ? '<span class="badge bg-success">Verified</span>' : p.status === "Pending" ? '<span class="badge bg-warning">Pending</span>' : '<span class="badge bg-danger">Rejected</span>';
        return '<tr><td>' + p.propertyId + '</td><td>' + p.ownerName + '</td><td>' + p.location + '</td><td>' + badge + '</td></tr>';
    }).join("");
}

function updatePropertyFormAccess() {
    if (!propertyForm) return;
    if (!canSubmitProperty()) {
        const existingNotice = document.getElementById("propertyAccessNotice");
        if (!existingNotice) {
            const notice = document.createElement("div");
            notice.id = "propertyAccessNotice"; notice.className = "alert alert-warning";
            notice.innerText = "Only admin or approved registrars can submit properties.";
            propertyForm.parentNode.insertBefore(notice, propertyForm);
        }
        propertyForm.querySelectorAll("input, textarea, select, button").forEach(el => { el.disabled = true; });
    }
}

let editingPropertyId = null;
let isAdminWallet = false;
function isAdmin() { return isAdminUser() || isAdminWallet; }
function updateAdminBadge() {
    const badge = document.getElementById("adminBadge");
    if (!badge) return;
    if (isAdmin()) { badge.classList.remove("d-none"); badge.innerText = "Admin"; } else { badge.classList.add("d-none"); }
}
async function confirmAction({ title, text, icon = "warning", confirmButtonText = "Yes", cancelButtonText = "Cancel" }) {
    const result = await Swal.fire({ title, text, icon, showCancelButton: true, confirmButtonText, cancelButtonText });
    return result.isConfirmed;
}
async function uploadDocumentToIPFS(file) {
    if (!file) return "";
    try {
        const formData = new FormData();
        formData.append("file", file);
        const r = await fetch(API + "/api/documents/upload", {
            method: "POST",
            headers: { "Authorization": "Bearer " + getToken() },
            body: formData
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Upload failed");
        // Return gateway URL if available, else raw CID
        return d.gateway || d.cid || file.name;
    } catch (err) {
        console.error("Pinata upload error:", err);
        return file.name;
    }
}

if (propertyForm) {
    propertyForm.addEventListener("submit", async function(e) {
        e.preventDefault();
        const propertyId = document.getElementById("propertyId").value;
        const ownerName = document.getElementById("ownerName").value;
        const location = document.getElementById("location").value;
        const area = document.getElementById("area").value;
        const documentFile = document.getElementById("documentFile").files[0];
        if (!propertyId || !ownerName || !location || !area) { Swal.fire({ icon: "error", title: "All fields are required" }); return; }
        if (!canSubmitProperty()) { Swal.fire({ icon: "error", title: "Only admin or approved registrars can submit properties" }); return; }
        
        const isEditing = Boolean(editingPropertyId);
        if (!isEditing && !contract) {
            Swal.fire({
                icon: "error",
                title: "Blockchain Wallet Required",
                text: "Please connect your MetaMask wallet and switch to Sepolia Testnet to register new properties on the blockchain."
            });
            return;
        }

        // 1. Show Loading State
        Swal.fire({
            title: isEditing ? "Updating Property" : "Adding Property",
            html: "Uploading document to Pinata IPFS...",
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        let ipfsHash = "";
        try {
            ipfsHash = await uploadDocumentToIPFS(documentFile);
        } catch (err) {
            console.log(err);
            ipfsHash = documentFile ? documentFile.name : "No File";
        }

        let blockchainIndex = null;
        if (contract && !isEditing) {
            // 2. Update Loading State
            Swal.update({
                html: "Writing property to Sepolia Blockchain..."
            });
            try {
                const tx = await contract.addProperty(propertyId, ownerName, location, area, ipfsHash || "");
                const receipt = await tx.wait();
                const addedEvent = receipt.events && receipt.events.find(ev => ev.event === "PropertyAdded");
                if (addedEvent && addedEvent.args) { blockchainIndex = Number(addedEvent.args.id); addActivity("Property Registered On-Chain"); }
            } catch (err) { 
                console.log("Blockchain add failed", err); 
                // Don't abort, continue to DB save
            }
        }
        
        // 3. Update Loading State
        Swal.update({
            html: "Saving property to database..."
        });

        const signerAddress = signer ? await signer.getAddress() : "";
        try {
            if (isEditing) { 
                await apiPut("/api/properties/" + editingPropertyId, { ownerName, location, area, ipfsHash: ipfsHash || "" }); 
                editingPropertyId = null; 
            } else { 
                await apiPost("/api/properties", { propertyId, ownerName, location, area, ipfsHash: ipfsHash || "", blockchainIndex, ownerAddress: signerAddress }); 
            }
            Swal.close();
            Swal.fire({ icon: "success", title: isEditing ? "Property Updated" : "Property Added Successfully" });
            addActivity(isEditing ? "Property Updated" : "New Property Added");
            propertyForm.reset();
            await loadProperties();
        } catch (err) { 
            Swal.close();
            Swal.fire({ icon: "error", title: "Error", text: err.message }); 
        }
    });
}

function displayProperties(filteredProperties) {
    if (!filteredProperties) filteredProperties = properties;
    const propertyTableBody = document.getElementById("propertyTableBody");
    if (!propertyTableBody) return;
    propertyTableBody.innerHTML = "";
    filteredProperties.forEach((property, index) => {
        const statusBadge = property.status === "Verified" ? '<span class="badge bg-success">Verified</span>' : property.status === "Pending" ? '<span class="badge bg-warning">Pending</span>' : '<span class="badge bg-danger">Rejected</span>';
        const docLink = property.ipfsHash && property.ipfsHash.startsWith("http") ? '<a href="' + property.ipfsHash + '" target="_blank" class="small text-primary">Doc Link</a>' : (property.ipfsHash || "No File");
        const certLink = property.certificateUri ? '<br><a href="' + property.certificateUri + '" target="_blank" class="small text-success">Certificate</a>' : "";
        const canManage = isAdmin() || property.registeredBy === localStorage.getItem("username");
        const adminActions = isAdmin() && property.status === "Pending" ? '<button class="btn btn-success btn-sm me-1" onclick="adminApproveProperty(\'' + property.propertyId + '\')">Verify</button><button class="btn btn-danger btn-sm" onclick="adminRejectProperty(\'' + property.propertyId + '\')">Reject</button>' : "";
        const userActions = canManage ? '<button class="btn btn-primary btn-sm me-1" onclick="editProperty(\'' + property.propertyId + '\')">Edit</button><button class="btn btn-danger btn-sm me-1" onclick="deleteProperty(\'' + property.propertyId + '\')">Delete</button>' : "";
        propertyTableBody.innerHTML += '<tr><td>' + (index+1) + '</td><td>' + property.propertyId + '</td><td>' + property.ownerName + '</td><td>' + property.location + '</td><td>' + property.area + '</td><td>' + statusBadge + '</td><td>' + docLink + certLink + '</td><td><button class="btn btn-success btn-sm me-1" onclick="viewPropertyById(\'' + property.propertyId + '\')">View</button>' + userActions + adminActions + '</td></tr>';
    });
}

async function deleteProperty(propertyId) {
    if (!await confirmAction({ title: "Delete Property?", text: "This action cannot be undone", confirmButtonText: "Yes Delete" })) return;
    try { await apiPut("/api/properties/" + propertyId, { status: "Rejected" }); Swal.fire({ icon: "success", title: "Property Deleted" }); await loadProperties(); }
    catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}

function editProperty(propertyId) {
    const property = properties.find(p => p.propertyId === propertyId);
    if (!property) return;
    editingPropertyId = propertyId;
    document.getElementById("propertyId").value = property.propertyId;
    document.getElementById("ownerName").value = property.ownerName;
    document.getElementById("location").value = property.location;
    document.getElementById("area").value = property.area;
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function adminApproveProperty(propertyId) {
    const property = properties.find(item => item.propertyId === propertyId);
    if (!property) return;
    if (!contract) {
        Swal.fire({
            icon: "error",
            title: "Blockchain Wallet Required",
            text: "Please connect your MetaMask wallet and switch to Sepolia Testnet to verify properties on-chain."
        });
        return;
    }
    if (!await confirmAction({ title: "Verify Property", text: "Approve and verify this property?", confirmButtonText: "Verify" })) return;
    const certificateUri = property.ipfsHash && property.ipfsHash.startsWith("http") ? property.ipfsHash : "";
    try {
        // Show Loading State
        Swal.fire({
            title: "Verifying Property",
            html: "Sending verification transaction to blockchain...",
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });
        const tx = await contract.verifyProperty(propertyId);
        await tx.wait();
        
        Swal.update({
            html: "Saving verification status to database..."
        });
        await apiPut("/api/properties/" + propertyId, { status: "Verified", certificateUri, onChainVerified: true });
        Swal.close();
        Swal.fire({ icon: "success", title: "Property Verified" });
        await loadProperties();
    } catch(err) {
        Swal.close();
        Swal.fire({ icon: "error", title: "Verification Failed", text: err.message });
    }
}

async function adminRejectProperty(propertyId) {
    if (!await confirmAction({ title: "Reject Property", text: "Reject this property?", icon: "error", confirmButtonText: "Reject" })) return;
    try { await apiPut("/api/properties/" + propertyId, { status: "Rejected", certificateUri: "" }); addActivity("Property Rejected"); await loadProperties(); }
    catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}

const searchInput = document.getElementById("searchInput");
if (searchInput) {
    searchInput.addEventListener("keyup", function() {
        const v = searchInput.value.toLowerCase();
        displayProperties(properties.filter(p => p.propertyId.toLowerCase().includes(v) || p.ownerName.toLowerCase().includes(v) || p.location.toLowerCase().includes(v)));
    });
}

function viewProperty(id) { const p = properties.find(pr => pr._id === id || pr.id === id); if (p) _showPropertyModal(p); }
function viewPropertyById(propertyId) { const p = properties.find(pr => pr.propertyId === propertyId); if (p) _showPropertyModal(p); }
function _showPropertyModal(property) {
    document.getElementById("modalPropertyId").innerText = property.propertyId;
    document.getElementById("modalOwner").innerText = property.ownerName;
    document.getElementById("modalLocation").innerText = property.location;
    document.getElementById("modalArea").innerText = property.area;
    document.getElementById("modalStatus").innerText = property.status;
    
    const docUrl = property.ipfsHash ? (property.ipfsHash.startsWith("http") ? property.ipfsHash : "https://gateway.pinata.cloud/ipfs/" + property.ipfsHash) : "";
    const modalDocumentImg = document.getElementById("modalDocumentImg");
    const modalDocumentContainer = document.getElementById("modalDocumentContainer");
    const modalDocument = document.getElementById("modalDocument");
    
    if (docUrl) {
        if (modalDocument) {
            modalDocument.href = docUrl;
            modalDocument.innerText = "Open Document Link";
            modalDocument.classList.remove("d-none");
        }
        if (modalDocumentImg && modalDocumentContainer) {
            modalDocumentImg.src = docUrl;
            modalDocumentContainer.style.display = "block";
            modalDocumentImg.onerror = function() {
                modalDocumentContainer.style.display = "none";
            };
        }
    } else {
        if (modalDocument) {
            modalDocument.innerText = "No File Uploaded";
            modalDocument.href = "#";
            modalDocument.classList.add("d-none");
        }
        if (modalDocumentContainer) modalDocumentContainer.style.display = "none";
    }

    const mow = document.getElementById("modalOwnerWallet"); if (mow) mow.innerText = property.ownerAddress || "Not available";
    const mvo = document.getElementById("modalVerifiedOnChain"); if (mvo) mvo.innerText = property.onChainVerified ? "Yes" : "No";
    const mc = document.getElementById("modalCertificate"); if (mc) mc.innerHTML = property.certificateUri ? '<a href="' + property.certificateUri + '" target="_blank">Download Certificate</a>' : "No certificate issued yet.";
    new bootstrap.Modal(document.getElementById("propertyModal")).show();
}

// ======================= DASHBOARD STATS =======================
const totalProperties = document.getElementById("totalProperties");
const totalTransfers = document.getElementById("totalTransfers");
const totalComplaints = document.getElementById("totalComplaints");
const totalLiveRecords = document.getElementById("totalLiveRecords");
const totalUsers = document.getElementById("totalUsers");

let _dashChartDonut = null;
let _dashChartBar = null;

function updateDashboardStats() {
    if (totalProperties) totalProperties.innerText = properties.length;
    if (totalLiveRecords) totalLiveRecords.innerText = properties.length;
    if (totalUsers) totalUsers.innerText = new Set(properties.map(p => p.ownerName)).size;
    const transfersPromise = totalTransfers ? apiGet("/api/transfers").then(d => { totalTransfers.innerText = d.length; return d; }).catch(() => []) : Promise.resolve([]);
    const complaintsPromise = totalComplaints ? apiGet("/api/complaints").then(d => { totalComplaints.innerText = d.length; return d; }).catch(() => []) : Promise.resolve([]);
    Promise.all([transfersPromise, complaintsPromise]).then(([transferData, complaintData]) => {
        renderDashboardCharts(transferData, complaintData);
    });
}

function renderDashboardCharts(transferData, complaintData) {
    const donutCanvas = document.getElementById("propertyChart");
    if (!donutCanvas) return;

    // --- Destroy old charts ---
    if (_dashChartDonut) { _dashChartDonut.destroy(); _dashChartDonut = null; }
    if (_dashChartBar) { _dashChartBar.destroy(); _dashChartBar = null; }

    // Counts
    const verified = properties.filter(p => p.status === "Verified").length;
    const pending  = properties.filter(p => p.status === "Pending").length;
    const rejected = properties.filter(p => p.status === "Rejected").length;
    const totalT   = transferData.length;
    const totalC   = complaintData.length;

    // --- Donut: Property Status Distribution ---
    donutCanvas.style.maxHeight = "260px";
    _dashChartDonut = new Chart(donutCanvas, {
        type: "doughnut",
        data: {
            labels: ["Verified", "Pending", "Rejected"],
            datasets: [{
                data: [verified, pending, rejected],
                backgroundColor: ["#22c55e", "#f59e0b", "#ef4444"],
                borderWidth: 2,
                borderColor: "#fff",
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            cutout: "65%",
            plugins: {
                legend: { position: "bottom", labels: { padding: 16, font: { size: 13 } } },
                title: { display: true, text: "Property Status Distribution", font: { size: 15, weight: "bold" }, padding: { bottom: 12 } }
            }
        }
    });

    // --- Bar Chart: Summary Overview ---
    let barCanvas = document.getElementById("overviewChart");
    if (!barCanvas) {
        barCanvas = document.createElement("canvas");
        barCanvas.id = "overviewChart";
        barCanvas.style.maxHeight = "220px";
        barCanvas.style.marginTop = "24px";
        donutCanvas.parentNode.appendChild(barCanvas);
    }
    _dashChartBar = new Chart(barCanvas, {
        type: "bar",
        data: {
            labels: ["Properties", "Verified", "Pending", "Transfers", "Complaints"],
            datasets: [{
                label: "Count",
                data: [properties.length, verified, pending, totalT, totalC],
                backgroundColor: ["#6366f1", "#22c55e", "#f59e0b", "#3b82f6", "#f97316"],
                borderRadius: 6,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                title: { display: true, text: "System Overview", font: { size: 15, weight: "bold" }, padding: { bottom: 12 } }
            },
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: "rgba(0,0,0,0.05)" } },
                x: { grid: { display: false } }
            }
        }
    });
}


// ======================= TRANSFER SYSTEM =======================
const transferForm = document.getElementById("transferForm");
const transferProperty = document.getElementById("transferProperty");
let transfers = [];
async function loadTransfers() {
    try { transfers = await apiGet("/api/transfers"); displayTransfers(); updateDashboardStats(); }
    catch (err) { console.error("Error loading transfers:", err); }
}
function loadPropertyOptions() {
    if (!transferProperty) return;
    transferProperty.innerHTML = '<option value="">Select Property</option>';
    properties.forEach(p => { transferProperty.innerHTML += '<option value="' + p.propertyId + '">' + p.propertyId + " - " + p.ownerName + '</option>'; });
}
if (transferForm) {
    transferForm.addEventListener("submit", async function(e) {
        e.preventDefault();
        const selectedPropertyId = transferProperty.value;
        const newOwnerName = document.getElementById("newOwner").value;
        if (!selectedPropertyId || !newOwnerName) { Swal.fire({ icon: "error", title: "All fields required" }); return; }
        const property = properties.find(p => p.propertyId === selectedPropertyId);
        if (!property) return;
        const transferId = "TR-" + Date.now() + "-" + Math.random().toString(36).substring(2,6).toUpperCase();
        try {
            await apiPost("/api/transfers", { transferId, propertyId: property.propertyId, currentOwner: localStorage.getItem("username"), currentOwnerName: property.ownerName, newOwner: newOwnerName, newOwnerName });
            Swal.fire({ icon: "success", title: "Transfer Requested", text: "The transfer request is pending admin approval." });
            addActivity("Ownership Transfer Requested");
            transferForm.reset();
            await loadProperties(); await loadTransfers();
        } catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
    });
}
function displayTransfers() {
    const transferTableBody = document.getElementById("transferTableBody");
    if (!transferTableBody) return;
    transferTableBody.innerHTML = "";
    transfers.forEach((transfer, index) => {
        const statusBadge = transfer.status === "Approved" ? '<span class="badge bg-success">Approved</span>' : transfer.status === "Rejected" ? '<span class="badge bg-danger">Rejected</span>' : '<span class="badge bg-warning">Pending</span>';
        const actions = isAdmin() && transfer.status === "Pending" ? '<button class="btn btn-success btn-sm me-1" onclick="approveTransfer(\'' + transfer.transferId + '\')">Approve</button><button class="btn btn-danger btn-sm" onclick="rejectTransfer(\'' + transfer.transferId + '\')">Reject</button>' : "";
        transferTableBody.innerHTML += '<tr><td>' + (index+1) + '</td><td><code>' + transfer.transferId + '</code></td><td>' + transfer.propertyId + '</td><td>' + transfer.currentOwnerName + '</td><td>' + transfer.newOwnerName + '</td><td>' + (transfer.currentOwner || "-") + '</td><td>' + statusBadge + '</td><td>' + new Date(transfer.createdDate).toLocaleDateString() + '</td><td>' + actions + '</td></tr>';
    });
}
async function approveTransfer(transferId) {
    if (!isAdmin()) return;
    if (!contract) {
        Swal.fire({
            icon: "error",
            title: "Blockchain Wallet Required",
            text: "Please connect your MetaMask wallet and switch to Sepolia Testnet to approve transfers on-chain."
        });
        return;
    }
    if (!await confirmAction({ title: "Approve Transfer", text: "Approve this transfer request?", confirmButtonText: "Approve" })) return;
    const transfer = transfers.find(item => item.transferId === transferId);
    if (!transfer || transfer.status !== "Pending") return;
    try {
        await apiPut("/api/transfers/" + transferId, { status: "Approved" });
        const property = properties.find(item => item.propertyId === transfer.propertyId);
        if (property && contract && property.blockchainIndex !== null && property.blockchainIndex !== undefined) {
            contract.transferOwnership(property.blockchainIndex, transfer.newOwnerName)
            .then(tx => { Swal.fire({ icon: "info", title: "Blockchain Transfer Processing" }); return tx.wait(); })
            .then(() => { Swal.fire({ icon: "success", title: "Transfer Approved On Chain" }); loadBlockchainProperties(); })
            .catch(err => { console.log("Blockchain transfer failed", err); });
        }
        Swal.fire({ icon: "success", title: "Transfer Approved", text: "Property ownership has been updated." });
        addActivity("Transfer Approved");
        await loadProperties(); await loadTransfers();
    } catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}
async function rejectTransfer(transferId) {
    if (!isAdmin()) return;
    if (!await confirmAction({ title: "Reject Transfer", text: "Reject this transfer request?", icon: "error", confirmButtonText: "Reject" })) return;
    try { await apiPut("/api/transfers/" + transferId, { status: "Rejected" }); Swal.fire({ icon: "error", title: "Transfer Rejected" }); addActivity("Transfer Rejected"); await loadTransfers(); }
    catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}

// ======================= COMPLAINT SYSTEM =======================
const complaintForm = document.getElementById("complaintForm");
const complaintProperty = document.getElementById("complaintProperty");
let complaints = [];
async function loadComplaints() {
    try { complaints = await apiGet("/api/complaints"); displayComplaints(); updateDashboardStats(); }
    catch (err) { console.error("Error loading complaints:", err); }
}
function loadComplaintProperties() {
    if (!complaintProperty) return;
    complaintProperty.innerHTML = '<option value="">Select Property</option>';
    properties.forEach(p => { complaintProperty.innerHTML += '<option value="' + p.propertyId + '">' + p.propertyId + " - " + p.ownerName + '</option>'; });
}
if (complaintForm) {
    complaintForm.addEventListener("submit", async function(e) {
        e.preventDefault();
        const selectedProperty = complaintProperty.value;
        const complaintType = document.getElementById("complaintType").value;
        const complaintDescription = document.getElementById("complaintDescription").value;
        if (!selectedProperty || !complaintType || !complaintDescription) { Swal.fire({ icon: "error", title: "All fields required" }); return; }
        const complaintId = "CMP-" + Date.now() + "-" + Math.random().toString(36).substring(2,6).toUpperCase();
        try {
            await apiPost("/api/complaints", { complaintId, propertyId: selectedProperty, title: complaintType, description: complaintDescription });
            Swal.fire({ icon: "success", title: "Complaint Submitted" });
            addActivity("New Complaint Submitted");
            complaintForm.reset();
            await loadComplaints();
        } catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
    });
}
function displayComplaints() {
    const complaintTableBody = document.getElementById("complaintTableBody");
    if (!complaintTableBody) return;
    complaintTableBody.innerHTML = "";
    complaints.forEach((complaint, index) => {
        const statusBadge = complaint.status === "Resolved" ? '<span class="badge bg-success">Resolved</span>' : '<span class="badge bg-warning">Pending</span>';
        const actions = isAdmin() && complaint.status === "Pending" ? '<button class="btn btn-success btn-sm me-1" onclick="approveComplaint(\'' + complaint.complaintId + '\')">Resolve</button>' : "";
        complaintTableBody.innerHTML += '<tr><td>' + (index+1) + '</td><td>' + complaint.propertyId + '</td><td>' + complaint.title + '</td><td>' + complaint.description + '</td><td>' + statusBadge + '</td><td>' + new Date(complaint.createdDate).toLocaleDateString() + '</td><td>' + actions + '</td></tr>';
    });
}
async function approveComplaint(complaintId) {
    if (!isAdmin()) return;
    if (!await confirmAction({ title: "Resolve Complaint", text: "Mark this complaint as resolved?", confirmButtonText: "Resolve" })) return;
    try { await apiPut("/api/complaints/" + complaintId, { status: "Resolved" }); Swal.fire({ icon: "success", title: "Complaint Resolved" }); addActivity("Complaint Resolved"); await loadComplaints(); }
    catch (err) { Swal.fire({ icon: "error", title: "Error", text: err.message }); }
}
async function rejectComplaint(complaintId) { await approveComplaint(complaintId); }

// ======================= ACTIVITY SYSTEM =======================
let activities = JSON.parse(localStorage.getItem("activities")) || [];
function addActivity(action) {
    activities.unshift({ action, time: new Date().toLocaleString() });
    localStorage.setItem("activities", JSON.stringify(activities));
    displayActivities();
}
function displayActivities() {
    const activityList = document.getElementById("activityList");
    if (!activityList) return;
    activityList.innerHTML = "";
    activities.forEach(a => { activityList.innerHTML += '<li class="list-group-item d-flex justify-content-between"><span>' + a.action + '</span><small>' + a.time + '</small></li>'; });
}

// ======================= INITIAL DATA LOAD =======================
if (!isAuthPage) {
    loadProperties().then(() => { loadTransfers(); loadComplaints(); displayActivities(); updateDashboardStats(); });
    autoConnect();
}

// ======================= DATATABLE =======================
$(document).ready(function() { if ($("#propertyTable").length) { $('#propertyTable').DataTable(); } });

// ======================= CHART =======================
const propertyChart = document.getElementById("propertyChart");
if (propertyChart) {
    setTimeout(() => {
        new Chart(propertyChart, { type: 'doughnut', data: { labels: ['Verified', 'Pending', 'Disputed'], datasets: [{ data: [properties.filter(p=>p.status==="Verified").length, properties.filter(p=>p.status==="Pending").length, properties.filter(p=>p.status==="Disputed").length], backgroundColor: ['#16a34a','#eab308','#dc2626'] }] } });
    }, 1500);
}

// ======================= DARK MODE =======================
const themeToggle = document.getElementById("themeToggle");
function setThemeButtonText(isDark) { if (!themeToggle) return; themeToggle.innerText = isDark ? "Light Mode" : "Dark Mode"; }
const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") { document.body.classList.add("dark-mode"); setThemeButtonText(true); }
if (themeToggle) {
    themeToggle.addEventListener("click", function() {
        const isDark = document.body.classList.toggle("dark-mode");
        localStorage.setItem("theme", isDark ? "dark" : "light");
        setThemeButtonText(isDark);
    });
}

// ======================= EXPORT =======================
function exportExcel() { const ws = XLSX.utils.json_to_sheet(properties); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Properties"); XLSX.writeFile(wb, "properties-report.xlsx"); }
function exportPDF() { const { jsPDF } = window.jspdf; const doc = new jsPDF(); doc.text("Land Registry Properties Report", 14, 15); doc.autoTable({ head: [["Property ID","Owner","Location","Area","Status"]], body: properties.map(p=>[p.propertyId,p.ownerName,p.location,p.area,p.status]), startY: 25 }); doc.save("properties-report.pdf"); }
function printReport() { window.print(); }

// ======================= BLOCKCHAIN =======================
let provider, signer, contract;
const contractAddress = "0xF446A8ebC5005c988f218aB83b5D3D786cc13761";
const contractABI = [
    "function addProperty(string,string,string,string,string) public returns (uint)",
    "function getPropertyCount() public view returns (uint)",
    "function getProperty(uint) public view returns (uint,string,string,address,string,string,string,bool,string)",
    "function transferOwnership(uint,string) public",
    "function verifyProperty(uint,string) public",
    "function admin() public view returns (address)"
];

function updateWalletUI(address, wrongNetwork = false) {
    const connectWalletBtn = document.getElementById("connectWallet");
    if (!connectWalletBtn) return;
    if (wrongNetwork) {
        connectWalletBtn.innerText = "Switch to Sepolia";
        connectWalletBtn.className = "btn btn-danger";
    } else if (address) {
        const shortAddress = address.substring(0, 6) + "..." + address.substring(address.length - 4);
        connectWalletBtn.innerText = shortAddress;
        connectWalletBtn.className = "btn btn-success";
    } else {
        connectWalletBtn.innerText = "Connect Wallet";
        connectWalletBtn.className = "btn btn-primary";
    }
}

async function connectWalletProcess(silent = false) {
    if (!window.ethereum) {
        if (!silent) Swal.fire({ icon: "error", title: "MetaMask Not Found", text: "Please install MetaMask to interact with the blockchain." });
        return;
    }
    try {
        if (!silent) {
            await window.ethereum.request({ method: "eth_requestAccounts" });
        }
        provider = new ethers.BrowserProvider(window.ethereum);
        const network = await provider.getNetwork();
        const chainId = Number(network.chainId);
        
        if (chainId !== 11155111) {
            updateWalletUI(null, true);
            localStorage.setItem("walletConnected", "true");
            if (!silent) {
                Swal.fire({
                    title: "Wrong Network",
                    text: "Please switch to Sepolia Test Network in MetaMask.",
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: "Switch Network"
                }).then(async (result) => {
                    if (result.isConfirmed) {
                        try {
                            await window.ethereum.request({
                                method: "wallet_switchEthereumChain",
                                params: [{ chainId: "0xaa36a7" }],
                            });
                        } catch (err) {
                            if (err.code === 4902) {
                                await window.ethereum.request({
                                    method: "wallet_addEthereumChain",
                                    params: [{
                                        chainId: "0xaa36a7",
                                        chainName: "Sepolia Test Network",
                                        nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
                                        rpcUrls: ["https://sepolia.infura.io/v3/"],
                                        blockExplorerUrls: ["https://sepolia.etherscan.io"]
                                    }],
                                });
                            }
                        }
                    }
                });
            }
            return;
        }
        
        signer = await provider.getSigner();
        contract = new ethers.Contract(contractAddress, contractABI, signer);
        const signerAddress = await signer.getAddress();
        localStorage.setItem("walletConnected", "true");
        
        try {
            const adminAddress = await contract.admin();
            isAdminWallet = signerAddress.toLowerCase() === adminAddress.toLowerCase();
        } catch (e) {
            console.log("Unable to read admin:", e);
        }
        updateAdminBadge();
        updateWalletUI(signerAddress);
        
        if (!silent) {
            Swal.fire({ icon: "success", title: "Wallet Connected", text: "Connected to " + signerAddress });
        }
        
        loadBlockchainCount();
        loadBlockchainProperties();
    } catch (error) {
        console.error("Wallet connection error:", error);
        localStorage.setItem("walletConnected", "false");
        updateWalletUI(null);
    }
}

async function autoConnect() {
    if (window.ethereum && localStorage.getItem("walletConnected") === "true") {
        try {
            const accounts = await window.ethereum.request({ method: "eth_accounts" });
            if (accounts.length > 0) {
                await connectWalletProcess(true);
            } else {
                updateWalletUI(null);
            }
        } catch (e) {
            console.log("Auto-connect failed:", e);
        }
    }
}

// Wallet button click handler
const connectWallet = document.getElementById("connectWallet");
if (connectWallet) {
    connectWallet.addEventListener("click", async function () {
        if (localStorage.getItem("walletConnected") === "true") {
            if (!signer) {
                await connectWalletProcess(false);
            } else {
                const signerAddress = await signer.getAddress();
                Swal.fire({
                    title: "Wallet Connected",
                    html: "<strong>Connected Address:</strong><br><code style='font-size:0.85em;'>" + signerAddress + "</code>",
                    icon: "info",
                    showCancelButton: true,
                    confirmButtonText: "Disconnect Wallet",
                    cancelButtonText: "Close"
                }).then((result) => {
                    if (result.isConfirmed) {
                        localStorage.setItem("walletConnected", "false");
                        provider = signer = contract = null;
                        isAdminWallet = false;
                        updateAdminBadge();
                        updateWalletUI(null);
                        loadProperties();
                        Swal.fire({ icon: "success", title: "Disconnected", text: "Wallet disconnected successfully." });
                    }
                });
            }
        } else {
            await connectWalletProcess(false);
        }
    });
}

// Listen for account / chain changes
if (window.ethereum) {
    window.ethereum.on("accountsChanged", function (accounts) {
        if (accounts.length === 0) {
            localStorage.setItem("walletConnected", "false");
            provider = signer = contract = null;
            isAdminWallet = false;
            updateAdminBadge();
            updateWalletUI(null);
            loadProperties();
        } else {
            if (localStorage.getItem("walletConnected") === "true") {
                connectWalletProcess(true);
            }
        }
    });
    
    window.ethereum.on("chainChanged", function () {
        window.location.reload();
    });
}

async function loadBlockchainCount() {
    if (contract) { try { console.log("Blockchain Count:", Number(await contract.getPropertyCount())); } catch (e) { console.log(e); } }
}

async function loadBlockchainProperties() {
    if (!contract) return;
    try {
        const count = Number(await contract.getPropertyCount());
        for (let i = 0; i < count; i++) {
            const pd = await contract.getProperty(i);
            const cp = { blockchainIndex: Number(pd[0]), propertyId: pd[1], ownerAddress: pd[3], verified: pd[7], certificateUri: pd[8] };
            const lp = properties.find(p => p.blockchainIndex === cp.blockchainIndex || p.propertyId === cp.propertyId);
            if (lp) { await apiPut("/api/properties/" + lp.propertyId, { ownerAddress: cp.ownerAddress, onChainVerified: cp.verified, certificateUri: cp.certificateUri || lp.certificateUri, blockchainIndex: cp.blockchainIndex }).catch(() => { }); }
        }
        await loadProperties();
    } catch (error) { console.log("Unable to load blockchain properties:", error); }
}
`;

fs.writeFileSync(outFile, code, 'utf8');
console.log('Written app.js successfully. Lines:', code.split('\n').length);
