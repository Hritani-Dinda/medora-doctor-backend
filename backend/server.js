require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/config/db");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Connect to DB
connectDB();

// Routes
app.use("/provider", require("./src/routes/provider")); 
app.use("/auth", require("./src/routes/auth"));
// app.use("/patients", require("./src/routes/patients"));
// app.use("/documents", require("./src/routes/documents"));

app.get("/", (req, res) => {
  res.send("Medora Backend Running...");
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
