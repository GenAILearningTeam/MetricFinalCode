import React, { useEffect, useMemo, useState } from "react";
import { DEFAULT_REGISTERED_USER_PASSWORD, storageKeys, syncRegisteredDemoUsers } from "../config/demoUsers.js";
import styles from "./UserManagementPage.module.css";

const roles = ["Developer", "Product Owner", "Responsible AI Officer"];
const storageKey = storageKeys.registeredUsers;
const initialUsers = [
  {
    id: "demo-john-sinha",
    username: "Developer1",
    name: "John Sinha",
    email: "john.sinha@bankofbaroda.com",
    employeeId: "BOB-AI-9021",
    branch: "Baroda Corporate Centre (BKC)",
    role: "Developer",
  },
];

function isSavedUserRecord(user) {
  return Boolean(
    user &&
      typeof user.id === "string" &&
      typeof user.name === "string" &&
      typeof user.email === "string" &&
      typeof user.employeeId === "string" &&
      typeof user.branch === "string" &&
      roles.includes(user.role),
  );
}

function createLoginUsername(user, index) {
  const source = user.username || user.email?.split("@")[0] || user.employeeId || user.name;
  let username = String(source || "").replace(/[^A-Za-z0-9]/g, "");
  if (username.length < 6) {
    username = `${username}${String(user.employeeId || `user${index + 1}`).replace(/[^A-Za-z0-9]/g, "")}`;
  }
  return username.slice(0, 30);
}

function getSavedUsers() {
  try {
    const savedUsers = localStorage.getItem(storageKey);
    if (savedUsers === null) return initialUsers;
    const parsedUsers = JSON.parse(savedUsers);
    if (!Array.isArray(parsedUsers)) return initialUsers;
    const normalizedUsers = parsedUsers.map((user) =>
      user?.role === "AI Officer" ? { ...user, role: "Responsible AI Officer" } : user,
    );
    if (!normalizedUsers.every(isSavedUserRecord)) return initialUsers;
    return normalizedUsers.map((user, index) => ({
      ...user,
      username: user.username || createLoginUsername(user, index),
    }));
  } catch {
    return initialUsers;
  }
}

function ActionIcon({ type }) {
  return type === "edit" ? (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="m12.8 3.2 4 4M3 17l3.8-.8L16.3 6.7a2.1 2.1 0 0 0-3-3L3.8 13.2 3 17Z" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M4 5.5h12M7 5.5V3.8h6v1.7m-7.5 0 .7 11h7.6l.7-11M8.2 8.5v5.5m3.6-5.5v5.5" />
    </svg>
  );
}

export default function UserManagementPage() {
  const [users, setUsers] = useState(getSavedUsers);
  const [activeRole, setActiveRole] = useState(roles[0]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({ username: "", name: "", email: "", employeeId: "", branch: "", role: "" });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(users));
      syncRegisteredDemoUsers(users);
    } catch {
      setFeedback("Unable to save users. Please enable browser storage and try again.");
    }
  }, [users]);

  useEffect(() => {
    if (!editingId) return undefined;
    document.getElementById("edit-user-name")?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") resetForm();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [editingId]);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return users.filter((user) => {
      const matchesRole = user.role === activeRole;
      const matchesSearch = !query || [user.name, user.username, user.email, user.employeeId, user.branch]
        .some((value) => value.toLocaleLowerCase().includes(query));
      return matchesRole && matchesSearch;
    });
  }, [activeRole, search, users]);

  function resetForm() {
    setForm({ username: "", name: "", email: "", employeeId: "", branch: "", role: "" });
    setEditingId(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const normalizedEmail = form.email.trim().toLocaleLowerCase();
    const normalizedEmployeeId = form.employeeId.trim().toLocaleLowerCase();
    const normalizedUsername = form.username.trim();
    if (!/^[A-Za-z0-9]{6,30}$/.test(normalizedUsername)) {
      setFeedback("Username must be 6 to 30 letters or numbers with no spaces or symbols.");
      return;
    }
    const duplicate = users.some((user) =>
      user.id !== editingId &&
      (user.username.toLocaleLowerCase() === normalizedUsername.toLocaleLowerCase() ||
        user.email.toLocaleLowerCase() === normalizedEmail ||
        user.employeeId.toLocaleLowerCase() === normalizedEmployeeId),
    );

    if (duplicate) {
      setFeedback("A user with this email address or employee ID already exists.");
      return;
    }

    const savedUser = {
      ...form,
      id: editingId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      username: normalizedUsername,
      name: form.name.trim(),
      email: form.email.trim(),
      employeeId: form.employeeId.trim(),
      branch: form.branch.trim(),
    };
    const nextUsers = editingId
      ? users.map((user) => user.id === editingId ? savedUser : user)
      : [...users, savedUser];
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextUsers));
      syncRegisteredDemoUsers(nextUsers);
    } catch {
      setFeedback("Unable to save users. Please enable browser storage and try again.");
      return;
    }
    setUsers(nextUsers);
    setActiveRole(savedUser.role);
    setSearch("");
    setFeedback(editingId ? "User details updated." : "User added successfully.");
    resetForm();
  }

  function startEditing(user) {
    setForm({ username: user.username, name: user.name, email: user.email, employeeId: user.employeeId, branch: user.branch, role: user.role });
    setEditingId(user.id);
    setActiveRole(user.role);
    setFeedback("");
  }

  function removeUser(id) {
    const nextUsers = users.filter((user) => user.id !== id);
    setUsers(nextUsers);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextUsers));
      syncRegisteredDemoUsers(nextUsers);
      setFeedback("User removed.");
    } catch {
      setFeedback("Unable to delete user. Please enable browser storage and try again.");
    }
  }

  return (
    <section className={styles.userManagement} aria-label="User management">
      <form className={styles.userForm} onSubmit={handleSubmit}>
        <h3>Add New User</h3>
        <div className={styles.formGrid}>
          <label className={styles.field} htmlFor="user-username">
            <span>Username <b>*</b></span>
            <input id="user-username" autoComplete="username" maxLength={30} minLength={6} onChange={(event) => setForm({ ...form, username: event.target.value })} pattern="[A-Za-z0-9]+" required value={editingId ? "" : form.username} />
          </label>
          <label className={styles.field} htmlFor="user-name">
            <span>Full Name <b>*</b></span>
            <input id="user-name" autoComplete="name" onChange={(event) => setForm({ ...form, name: event.target.value })} required value={editingId ? "" : form.name} />
          </label>
          <label className={styles.field} htmlFor="user-email">
            <span>Email ID <b>*</b></span>
            <input id="user-email" autoComplete="email" onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={editingId ? "" : form.email} />
          </label>
          <label className={styles.field} htmlFor="user-employee-id">
            <span>Employee ID <b>*</b></span>
            <input id="user-employee-id" onChange={(event) => setForm({ ...form, employeeId: event.target.value })} required value={editingId ? "" : form.employeeId} />
          </label>
          <label className={styles.field} htmlFor="user-branch">
            <span>Branch <b>*</b></span>
            <input id="user-branch" onChange={(event) => setForm({ ...form, branch: event.target.value })} required value={editingId ? "" : form.branch} />
          </label>
          <label className={styles.field} htmlFor="user-role">
            <span>Role <b>*</b></span>
            <select id="user-role" onChange={(event) => setForm({ ...form, role: event.target.value })} required value={editingId ? "" : form.role}>
              <option disabled value="">Select user role...</option>
              {roles.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </label>
        </div>
        {!editingId && <p className={styles.defaultPasswordHint}>Login password for new users: <strong>{DEFAULT_REGISTERED_USER_PASSWORD}</strong></p>}
        <div className={styles.formFooter}>
          <p aria-live="polite" className={styles.feedback}>{editingId ? "" : feedback}</p>
          <button className={styles.saveButton} type="submit">Save</button>
        </div>
      </form>

      {editingId && (
        <div className={styles.modalBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) resetForm(); }}>
          <section aria-labelledby="edit-user-heading" aria-modal="true" className={styles.editModal} role="dialog">
            <div className={styles.modalHeader}>
              <div>
                <h3 id="edit-user-heading">Edit User</h3>
                <p>Update the selected user's details.</p>
              </div>
              <button aria-label="Close edit user dialog" className={styles.closeButton} onClick={resetForm} type="button">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m5 5 10 10M15 5 5 15" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className={styles.formGrid}>
                <label className={styles.field} htmlFor="edit-user-username">
                  <span>Username <b>*</b></span>
                  <input id="edit-user-username" autoComplete="username" maxLength={30} minLength={6} onChange={(event) => setForm({ ...form, username: event.target.value })} pattern="[A-Za-z0-9]+" required value={form.username} />
                </label>
                <label className={styles.field} htmlFor="edit-user-name">
                  <span>Full Name <b>*</b></span>
                  <input id="edit-user-name" autoComplete="name" onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} />
                </label>
                <label className={styles.field} htmlFor="edit-user-email">
                  <span>Email ID <b>*</b></span>
                  <input id="edit-user-email" autoComplete="email" onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={form.email} />
                </label>
                <label className={styles.field} htmlFor="edit-user-employee-id">
                  <span>Employee ID <b>*</b></span>
                  <input id="edit-user-employee-id" onChange={(event) => setForm({ ...form, employeeId: event.target.value })} required value={form.employeeId} />
                </label>
                <label className={styles.field} htmlFor="edit-user-branch">
                  <span>Branch <b>*</b></span>
                  <input id="edit-user-branch" onChange={(event) => setForm({ ...form, branch: event.target.value })} required value={form.branch} />
                </label>
                <label className={styles.field} htmlFor="edit-user-role">
                  <span>Role <b>*</b></span>
                  <select id="edit-user-role" onChange={(event) => setForm({ ...form, role: event.target.value })} required value={form.role}>
                    {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </label>
              </div>
              <p aria-live="polite" className={styles.modalFeedback}>{feedback}</p>
              <div className={styles.modalActions}>
                <button className={styles.cancelButton} onClick={resetForm} type="button">Cancel</button>
                <button className={styles.saveButton} type="submit">Save Changes</button>
              </div>
            </form>
          </section>
        </div>
      )}

      <div className={styles.tabsRow}>
        <div className={styles.tabs} aria-label="User role" role="tablist">
          {roles.map((role) => (
            <button
              aria-controls="registered-users-panel"
              aria-selected={activeRole === role}
              className={`${styles.tab}${activeRole === role ? ` ${styles.activeTab}` : ""}`}
              id={`role-tab-${role.toLowerCase().replaceAll(" ", "-")}`}
              key={role}
              onClick={() => { setActiveRole(role); setSearch(""); }}
              role="tab"
              type="button"
            >
              {role}<span>{users.filter((user) => user.role === role).length}</span>
            </button>
          ))}
        </div>
      </div>

      <section className={styles.registeredPanel} id="registered-users-panel" aria-labelledby="registered-users-heading" role="tabpanel">
        <div className={styles.panelHeader}>
          <h3 id="registered-users-heading">Registered {activeRole === "Responsible AI Officer" ? "Responsible AI Officers" : `${activeRole}s`}</h3>
          <label className={styles.searchField}>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><circle cx="8.7" cy="8.7" r="5.7" /><path d="m13 13 4 4" /></svg>
            <input aria-label={`Search ${activeRole.toLowerCase()}s`} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${activeRole.toLowerCase()}s...`} value={search} />
          </label>
        </div>
        <div className={styles.tableScroller}>
          <table>
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Username</th><th scope="col">Email ID</th><th scope="col">Employee ID</th><th scope="col">Branch</th><th scope="col"><span className={styles.visuallyHidden}>Actions</span></th></tr>
            </thead>
            <tbody>
              {visibleUsers.map((user) => (
                <tr key={user.id}>
                  <td data-label="Name">{user.name}</td>
                  <td data-label="Username">{user.username}</td>
                  <td data-label="Email ID">{user.email}</td>
                  <td data-label="Employee ID">{user.employeeId}</td>
                  <td data-label="Branch">{user.branch}</td>
                  <td className={styles.actionsCell} data-label="Actions">
                    <button aria-label={`Edit ${user.name}`} className={styles.editButton} onClick={() => startEditing(user)} title="Edit user" type="button"><ActionIcon type="edit" /></button>
                    <button aria-label={`Delete ${user.name}`} className={styles.deleteButton} onClick={() => removeUser(user.id)} title="Delete user" type="button"><ActionIcon type="delete" /></button>
                  </td>
                </tr>
              ))}
              {visibleUsers.length === 0 && (
                <tr><td className={styles.emptyState} colSpan="6">{search ? "No users match your search." : `No ${activeRole.toLowerCase()}s registered yet.`}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}