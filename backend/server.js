const express = require("express");
const dotenv = require("dotenv");
dotenv.config();
const db = require("./config/db");
const userRouter = require("./routes/userRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const courseRoutes = require("./routes/courseRoutes");
const authRouter = require("./routes/authRoutes");

const app = express();
app.use(express.json());


//auth
app.use("/api/v1/auth", authRouter);
//api health
app.get("/api/v1/health", async (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

//databse connection verify
app.get("/api/v1/database", async (req, res) => {
  try {
    const [result] = await db.query("SELECT 1 AS connected");
    res.status(200).json({
      success: true,
      message: "Database connected",
      data: result,
    });
  } catch (err) {
    console.log("Database error:", err.message);
    res.status(500).json({
      success: false,
      message: "Databse is not connected",
    });
  }
});

//post api- create course
app.use("/api/v1/course", courseRoutes);
//user router
app.use("/api/v1", userRouter);


//module router
app.use("/api/v1/modules", moduleRoutes);

app.listen(process.env.PORT, (err) => {
  console.log(`server started at the port ${process.env.PORT}`);
});
