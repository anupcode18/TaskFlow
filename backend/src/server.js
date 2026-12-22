import express from "express";

// Create an Express application
const app = express();

// Define server port
const PORT = 3000;

// middleware 
app.use(express.json());

// Create a basic route
app.get("/", (req, res) => {
    res.send("Welcome to TaskFlow API!");
});

app.post("/test", (req, res) => {
    console.log(req.body);

    res.json({
        message: "Data received successfully",
        receivedData: req.body
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});