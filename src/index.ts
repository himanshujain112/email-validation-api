import cors from "cors";
import express, { type Request, type Response } from "express";
import router from "./routes/email";

const PORT = process.env.PORT || 3000;
const app = express();

app.use(cors());
app.use(express.json());

app.use("/v1/email", router);

app.get("/ping", (req: Request, res: Response) => {
	return res.status(200).send("pong");
});

app.listen(PORT, () => {
	console.log(`Email Validator API running on port ${PORT}`);
});
