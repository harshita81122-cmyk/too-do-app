const STORAGE_KEY = "todo-tasks";
const PRIORITIES = ["low", "medium", "high"];
const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#new-task");
const priorityInput = document.querySelector("#task-priority");
const taskList = document.querySelector("#list");
const remainingCount = document.querySelector("#remaining-count");
const filterNavigation = document.querySelector(".filters");
const filterButtons = filterNavigation.querySelectorAll("[data-filter]");

function isTask(value) {
  return value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    typeof value.done === "boolean" &&
    PRIORITIES.includes(value.priority);
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);

  if (savedTasks === null) {
    return [];
  }

  let parsedTasks;
  try {
    parsedTasks = JSON.parse(savedTasks);
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.error("Saved tasks contain invalid JSON; starting with an empty list.", error);
      return [];
    }
    throw error;
  }

  if (!Array.isArray(parsedTasks) || !parsedTasks.every(isTask)) {
    console.error("Saved tasks have an invalid format; starting with an empty list.");
    return [];
  }

  return parsedTasks;
}

let tasks = loadTasks();
let currentFilter = "all";
let nextTaskId = tasks.reduce(
  (maxId, task) => Math.max(maxId, Number(task.id) || 0),
  0
) + 1;

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask(text, priority = "medium") {
  if (typeof text !== "string" || text.trim() === "") {
    console.error("Task text cannot be empty.");
    return false;
  } else if (!PRIORITIES.includes(priority)) {
    console.error(`Priority must be one of: ${PRIORITIES.join(", ")}.`);
    return false;
  } else {
    tasks.push({
      id: String(nextTaskId++),
      text: text.trim(),
      done: false,
      priority
    });

    render();
    saveTasks();
    return true;
  }
}

function toggleTask(id) {
  // find() returns the matching task so its done state can be toggled.
  const task = tasks.find(task => task.id === String(id));

  if (!task) {
    console.error(`No task found with id "${id}".`);
    return false;
  }

  task.done = !task.done;
  render();
  saveTasks();
  return true;
}

function deleteTask(id) {
  // filter() creates a new array without the task being deleted.
  const remainingTasks = tasks.filter(task => task.id !== String(id));

  if (remainingTasks.length === tasks.length) {
    console.error(`No task found with id "${id}".`);
    return false;
  }

  tasks = remainingTasks;
  render();
  saveTasks();
  return true;
}

function countRemaining() {
  // reduce() counts tasks that are not done.
  return tasks.reduce(
    (count, task) => count + (task.done ? 0 : 1),
    0
  );
}

function getVisibleTasks() {
  // filter() selects the tasks shown by the current view.
  return tasks.filter(task =>
    currentFilter === "all" ||
    (currentFilter === "active" && !task.done) ||
    (currentFilter === "done" && task.done)
  );
}

function render() {
  // map() turns each visible task into a list item.
  const items = getVisibleTasks().map(task => {
    const item = document.createElement("li");
    const taskInfo = document.createElement("div");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const taskText = document.createElement("span");
    const priorityBadge = document.createElement("span");
    const deleteButton = document.createElement("button");

    item.className = "task-item";
    taskInfo.className = "task-info";
    label.className = "task-label";
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.dataset.action = "toggle";
    checkbox.dataset.taskId = task.id;

    taskText.className = task.done ? "task-text task-text--done" : "task-text";
    taskText.textContent = task.text;
    label.append(checkbox, taskText);

    priorityBadge.className = `priority-badge priority-badge--${task.priority}`;
    priorityBadge.textContent = task.priority;
    taskInfo.append(label, priorityBadge);

    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.taskId = task.id;
    deleteButton.setAttribute("aria-label", `Delete ${task.text}`);
    deleteButton.textContent = "Delete";

    item.append(taskInfo, deleteButton);
    return item;
  });

  taskList.replaceChildren(...items);
  const count = countRemaining();
  remainingCount.textContent = `${count} ${count === 1 ? "task" : "tasks"} remaining`;
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  if (addTask(taskInput.value, priorityInput.value)) {
    taskInput.value = "";
    taskInput.focus();
  }
});

// Delegate checkbox changes from the list so rendered items need no individual listeners.
taskList.addEventListener("change", event => {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }

  if (event.target.dataset.action === "toggle") {
    toggleTask(event.target.dataset.taskId);
  }
});

// Delegate delete clicks from the list.
taskList.addEventListener("click", event => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const deleteButton = event.target.closest('button[data-action="delete"]');
  if (deleteButton && taskList.contains(deleteButton)) {
    deleteTask(deleteButton.dataset.taskId);
  }
});

// One listener handles all filter buttons through event delegation.
filterNavigation.addEventListener("click", event => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const button = event.target.closest("button[data-filter]");
  if (!button || !filterNavigation.contains(button)) {
    return;
  }

  currentFilter = button.dataset.filter;
  filterButtons.forEach(filterButton => {
    filterButton.setAttribute("aria-pressed", String(filterButton === button));
  });
  render();
});

render();
