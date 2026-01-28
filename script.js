const STORAGE_KEY = "todo_tasks";

function loadTasks() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getDueText(dueDate) {
  if (!dueDate) return "";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dueDate);
  const diffTime = due - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays > 0) return `Due in ${diffDays} day${diffDays > 1 ? "s" : ""}`;
  if (diffDays === 0) return "Due today";
  return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? "s" : ""}`;
}

let viewTasks = [];
let taskIdToDelete = null;

function debounce(fn, delay = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply( args), delay);
  };
}

function viewPage() {
  const taskList = document.getElementById("taskList");
  if (!taskList) return;

  taskList.innerHTML = "";
  viewTasks = loadTasks();

  if (viewTasks.length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "empty-message";
    emptyMessage.textContent = "No Tasks to display";
    taskList.appendChild(emptyMessage);
    return;
  }

  viewTasks.forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });

  taskList.addEventListener("click", handleViewActions);
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = "task-item";
  li.dataset.id = task.id;

  const row = document.createElement("div");
  row.className = "task-row";

  const name = document.createElement("span");
  name.className = "task-name";
  name.textContent = task.name;

  const actions = document.createElement("div");
  actions.className = "task-actions";

  actions.append(
    createIconButton("icons/view.svg", "View", "details"),
    createEditLink(task.id),
    createIconButton("icons/delete.svg", "Delete", "delete"),
  );

  row.append(name, actions);

  const details = document.createElement("div");
  details.className = "task-details hidden";

  if (task.description) {
    const p = document.createElement("p");
    p.textContent = task.description;
    details.appendChild(p);
  }

  if (task.dueDate) {
    const small = document.createElement("small");
    const dueText = getDueText(task.dueDate);
    small.textContent = dueText;

    if (dueText.startsWith("Overdue")) small.classList.add("overdue");
    else if (dueText === "Due today") small.classList.add("today");
    else small.classList.add("future");

    details.appendChild(small);
  }

  li.append(row, details);
  return li;
}

function handleViewActions(e) {
  const li = e.target.closest(".task-item");
  if (!li) return;

  const id = li.dataset.id;

  if (e.target.closest(".delete")) {
    taskIdToDelete = id;
    document.getElementById("deletePopup").classList.remove("hidden");
  }

  if (e.target.closest(".details")) {
    li.querySelector(".task-details").classList.toggle("hidden");
  }
}

function formPage() {
  const form = document.getElementById("taskForm");
  if (!form) return;

  const nameInput = document.getElementById("taskName");
  const descInput = document.getElementById("taskDescription");
  const dateInput = document.getElementById("taskDueDate");
  const title = document.getElementById("formTitle");

  const nameError = document.getElementById("taskNameError");
  const descError = document.getElementById("taskDescriptionError");
  const dateError = document.getElementById("taskDueDateError");

  // nameInput.addEventListener("keydown", (e) => {
  //   const isSpecialChar = /^[^a-zA-Z0-9 ]$/.test(e.key);

  //   if (e.ctrlKey || e.metaKey || e.altKey) return;

  //   if (isSpecialChar) {
  //       e.preventDefault();
  //     nameError.textContent = "Special characters are not allowed";
  //   } else {
  //     nameError.textContent = "";
  //   }
  // });

  function validateNameLive() {
    const cleaned = nameInput.value.replace(/[^a-zA-Z0-9 ]/g, "");
    if (cleaned !== nameInput.value) {
      nameError.textContent = "Special characters are not allowed";
      nameInput.value = cleaned;
    } else {
      nameError.textContent = "";
    }
  }
  nameInput.addEventListener("input", debounce(validateNameLive, 200));

  const params = new URLSearchParams(window.location.search);
  const taskId = params.get("id");
  let tasks = loadTasks();

  dateInput.min = new Date().toISOString().split("T")[0];

  if (taskId) {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      nameInput.value = task.name;
      descInput.value = task.description;
      dateInput.value = task.dueDate;
      title.textContent = "Edit Task";
    }
  }

  nameInput.focus();

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    let hasError = false;

    if (!nameInput.value.trim()) {
      nameError.textContent = "Task name is required";
      hasError = true;
    } else {
      nameError.textContent = "";
    }

    if (!descInput.value.trim()) {
      descError.textContent = "Task description is required";
      hasError = true;
    } else {
      descError.textContent = "";
    }

    if (!dateInput.value) {
      dateError.textContent = "Due date is required";
      hasError = true;
    } else {
      dateError.textContent = "";
    }

    if (hasError) return;

    const taskData = {
      name: nameInput.value.trim(),
      description: descInput.value.trim(),
      dueDate: dateInput.value,
    };

    if (taskId) {
      tasks = tasks.map((t) => (t.id === taskId ? { ...t, ...taskData } : t));
    } else {
      tasks.push({ id: crypto.randomUUID(), ...taskData });
    }

    saveTasks(tasks);
    window.location.href = "index.html";
  });
}

function createIconButton(src, alt, className) {
  const btn = document.createElement("button");
  btn.className = `icon-btn ${className}`;

  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;

  btn.appendChild(img);
  return btn;
}

function createEditLink(id) {
  const link = document.createElement("a");
  link.href = `form.html?id=${id}`;
  link.className = "icon-btn";

  const img = document.createElement("img");
  img.src = "icons/edit.svg";
  img.alt = "Edit";

  link.appendChild(img);
  return link;
}

function setupDeletePopup() {
  const popup = document.getElementById("deletePopup");
  const confirmBtn = document.getElementById("confirmDeleteBtn");
  const cancelBtn = document.getElementById("cancelDeleteBtn");

  confirmBtn.addEventListener("click", () => {
    if (taskIdToDelete) {
      viewTasks = viewTasks.filter((t) => t.id !== taskIdToDelete);
      saveTasks(viewTasks);
      viewPage();
      taskIdToDelete = null;
    }
    popup.classList.add("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    taskIdToDelete = null;
    popup.classList.add("hidden");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  viewPage();
  formPage();
  setupDeletePopup();
});
