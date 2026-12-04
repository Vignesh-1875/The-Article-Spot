
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Temporary student data
let students = [
    {
        id: 1,
        name: "Vignesh",
        department: "CSE",
        email: "vignesh@gmail.com"
    },
    {
        id: 2,
        name: "Arun",
        department: "IT",
        email: "arun@gmail.com"
    }
];

// GET - Retrieve all students
app.get("/api/students", (req, res) => {
    res.status(200).json(students);
});

// GET - Retrieve one student
app.get("/api/students/:id", (req, res) => {
    const student = students.find(
        s => s.id === Number(req.params.id)
    );

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.status(200).json(student);
});

// POST - Create a student
app.post("/api/students", (req, res) => {
    const { name, department, email } = req.body;

    if (!name || !department || !email) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    const newStudent = {
        id: Math.max(0, ...students.map(s => s.id)) + 1,
        name,
        department,
        email
    };

    students.push(newStudent);

    res.status(201).json(newStudent);
});

// PUT - Replace an entire student record
app.put("/api/students/:id", (req, res) => {
    const id = Number(req.params.id);

    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    const { name, department, email } = req.body;

    if (!name || !department || !email) {
        return res.status(400).json({
            message: "All fields are required for PUT"
        });
    }

    students[index] = { id, name, department, email };

    res.status(200).json(students[index]);
});

// PATCH - Update selected student fields
app.patch("/api/students/:id", (req, res) => {
    const student = students.find(
        s => s.id === Number(req.params.id)
    );

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    Object.assign(student, req.body);

    res.status(200).json(student);
});

// DELETE - Delete a student
app.delete("/api/students/:id", (req, res) => {
    const id = Number(req.params.id);

    const exists = students.some(s => s.id === id);

    if (!exists) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    students = students.filter(s => s.id !== id);

    res.status(200).json({
        message: "Student deleted successfully"
    });
});

// HEAD - Return headers without response body
app.head("/api/students", (req, res) => {
    res.status(200).end();
});

// OPTIONS - Return supported HTTP methods
app.options("/api/students", (req, res) => {
    res.set("Allow", "GET, HEAD, POST, OPTIONS");
    res.status(204).end();
});

app.options("/api/students/:id", (req, res) => {
    res.set("Allow", "GET, HEAD, PUT, PATCH, DELETE, OPTIONS");
    res.status(204).end();
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
