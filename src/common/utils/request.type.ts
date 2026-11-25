import type { Request } from "express";
import type { IUser } from "../../DB/models/user.model";
import type { JwtPayload } from "jsonwebtoken";

export interface IRequest extends Request {
    user?: IUser;
    decoded?: JwtPayload;
}


declare module "express-serve-static-core" {
    interface Request {
        user?: IUser;
        decoded?: JwtPayload;
    }
}
