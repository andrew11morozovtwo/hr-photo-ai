import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hrPhotoRouter from "./hr-photo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hrPhotoRouter);

export default router;
