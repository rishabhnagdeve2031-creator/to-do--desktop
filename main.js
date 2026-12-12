
const { app, BrowserWindow, Tray, Menu } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

let server;
let tray;
let isQuitting = false;
let mainWindow;

// Create the system tray
async function createTray() {
    const icon = await app.getFileIcon(process.execPath);

    tray = new Tray(icon);

    const contextMenu = Menu.buildFromTemplate([
        {
            label: "Open My Tasks",
            click: () => {
                mainWindow.show();
                mainWindow.focus();
            }
        },
        {
            label: "Exit",
            click: () => {
                isQuitting = true;
                app.quit();
            }
        }
    ]);

    tray.setToolTip("My Tasks");
    tray.setContextMenu(contextMenu);

    tray.on("click", () => {
        mainWindow.show();
        mainWindow.focus();
    });
}

// Create the task window
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 350,
        height: 450,
        x: 1000,
        y: 50,
        alwaysOnTop: true,
        resizable: false,
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadFile("index.html");

    mainWindow.on("close", (event) => {
        if (!isQuitting) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
}

// Start the task server
function startTaskServer() {
    const dataFile = path.join(app.getPath("userData"), "tasks.json");

    server = http.createServer((req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");

        if (req.method === "OPTIONS") {
            res.writeHead(204);
            return res.end();
        }

        if (req.method === "GET" && req.url.split("?")[0] === "/tasks") {
            fs.readFile(dataFile, "utf8", (err, data) => {
                if (err && err.code === "ENOENT") {
                    res.writeHead(200, { "Content-Type": "application/json" });
                    return res.end("[]");
                }

                if (err) {
                    res.writeHead(500);
                    return res.end("Could not read tasks");
                }

                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(data);
            });
        }
        else if (req.method === "POST" && req.url.split("?")[0] === "/tasks") {
            let body = "";

            req.on("data", chunk => {
                body += chunk;
            });

            req.on("end", () => {
                try {
                    const tasks = JSON.parse(body);

                    if (!Array.isArray(tasks)) {
                        throw new Error("Invalid tasks");
                    }

                    fs.writeFile(dataFile, JSON.stringify(tasks), err => {
                        if (err) {
                            res.writeHead(500);
                            return res.end("Could not save tasks");
                        }

                        res.writeHead(200, { "Content-Type": "application/json" });
                        res.end(JSON.stringify({ success: true }));
                    });
                } catch (error) {
                    res.writeHead(400);
                    res.end("Invalid task data");
                }
            });
        }
        else {
            res.writeHead(404);
            res.end("Not found");
        }
    });

    server.listen(3001, "127.0.0.1", () => {
        console.log("Task server running at http://127.0.0.1:3001");
        createWindow();
        createTray();
    });

    server.on("error", error => {
        console.error("Task server error:", error);
    });
}

// Start the application
app.whenReady().then(() => {
    app.setLoginItemSettings({
        openAtLogin: true
    });

    startTaskServer();
});

// Close the server when exiting
app.on("before-quit", () => {
    if (server) {
        server.close();
    }
});
