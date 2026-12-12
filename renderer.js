
const taskList = document.getElementById("task-list");

const API_URL = "http://127.0.0.1:3001/tasks";

let tasks = [];
let isSaving = false;

// Display tasks in desktop widget
function showTasks() {

    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML = "<li>No tasks available</li>";
        return;
    }

    tasks.forEach(function(task) {

        const li = document.createElement("li");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        const taskText = document.createElement("span");
        taskText.textContent = task.text;

        if (task.completed) {
            taskText.style.textDecoration = "line-through";
            taskText.style.color = "#999";
        }

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.style.marginLeft = "10px";
        deleteButton.style.cursor = "pointer";

        li.appendChild(checkbox);
        li.appendChild(taskText);
        li.appendChild(deleteButton);

        taskList.appendChild(li);

    });

}

// Get tasks from shared storage
async function loadTasks() {

    if (isSaving) return;

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not load tasks");
        }

        tasks = await response.json();

        showTasks();

    }
    catch (error) {
        console.error("Error loading tasks:", error);
    }

}

// Save tasks to shared storage
async function saveTasks() {

    isSaving = true;

    try {

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(tasks)
        });

        if (!response.ok) {
            throw new Error("Could not save tasks");
        }

    }
    catch (error) {
        console.error("Error saving tasks:", error);
    }
    finally {
        isSaving = false;
    }

}

// Check or delete tasks
taskList.addEventListener("click", async function(e) {

    const li = e.target.closest("li");

    if (!li) return;

    const index = Array.from(taskList.children).indexOf(li);

    if (index < 0 || !tasks[index]) return;

    if (e.target.type === "checkbox") {

        tasks[index].completed = e.target.checked;

    }

    else if (e.target.tagName === "BUTTON") {

        tasks.splice(index, 1);

    }

    else {
        return;
    }

    showTasks();

    await saveTasks();

});

// Load tasks when widget opens
loadTasks();

// Check for website changes every second
setInterval(loadTasks, 1000);
