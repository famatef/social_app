import type { Response, Request, NextFunction } from "express";

export const successResponse = (fn:Function) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const {message= "success", data = undefined, statusCode = 200,meta=undefined} = await fn(req, res, next);
        if(res.headersSent) return;
        return res.status(statusCode).json({message, data,meta});
    }
}