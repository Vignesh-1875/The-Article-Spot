
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./db");
const Student = require("./models/Student");

const app = express();

app.use(cors());
app.use(express.json());

// GET - Retrieve all students
app.get("/api/students", async (req, res) => {
    try {
        const students = await Student.find();

        res.status(200).json(students);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET - Retrieve one student
app.get("/api/students/:id", async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json(student);

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// POST - Create a student
app.post("/api/students", async (req, res) => {
    try {
        const { name, department, email } = req.body;

        if (!name || !department || !email) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const newStudent = await Student.create({
            name,
            department,
            email
        });

        res.status(201).json(newStudent);

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PUT - Replace an entire student record
app.put("/api/students/:id", async (req, res) => {
    try {
        const { name, department, email } = req.body;

        if (!name || !department || !email) {
            return res.status(400).json({
                message: "All fields are required for PUT"
            });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { name, department, email },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json(student);

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PATCH - Update selected student fields
app.patch("/api/students/:id", async (req, res) => {
    try {
        const updates = {};

        const allowedFields = ["name", "department", "email"];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Provide at least one valid field"
            });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json(student);

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE - Delete a student
app.delete("/api/students/:id", async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json({
            message: "Student deleted successfully"
        });

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// HEAD
app.head("/api/students", async (req, res) => {
    res.status(200).end();
});

// OPTIONS
app.options("/api/students", (req, res) => {
    res.set("Allow", "GET, HEAD, POST, OPTIONS");
    res.status(204).end();
});

app.options("/api/students/:id", (req, res) => {
    res.set("Allow", "GET, HEAD, PUT, PATCH, DELETE, OPTIONS");
    res.status(204).end();
});

// Start server only after database connects
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
};

startServer();
