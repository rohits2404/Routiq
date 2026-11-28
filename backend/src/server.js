import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Routiq Server Is Live!");
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
    console.log(`Server Running On http://localhost:${PORT}`);
});
