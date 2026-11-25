import { Request, Response, NextFunction } from "express";
import { IUser } from "../../DB/models/user.model";
import userModel from "../../DB/models/user.model";
import { AppError } from "../../common/utils/globalErrorHandling";
import { HydratedDocument } from "mongoose";
import { DBRepository } from "../../DB/repositories/db.repository";
import { UserRepository } from "../../DB/repositories/user.repositories";
import { GenderEnum } from "../../common/enum/user.enum";
import { S3Service } from "../../common/service/s3.service";
import jwt from "jsonwebtoken";

class AuthService {
    private readonly _userRepo = new UserRepository()
    private readonly userModel =userModel
    private readonly S3Service = new S3Service();
    constructor() {
        
    }
    signUp = async (req: Request, res: Response, next: NextFunction) => {
        const {fName,lName,email,password,phone,gender}:IUser = req.body;
        const emailExists = await this._userRepo.findOne({ filter: { email }, options: {} });
        if (emailExists) throw new AppError("Email already exists", 400);
        const user =await this._userRepo.create({ fName, lName, email, password, phone, gender }as Partial<IUser>);
        res.status(200).json({ message: "User signed up successfully", user });

    }
    signIn = async (req: Request, res: Response, next: NextFunction) => {
        let { email, password }= req.body;
        const emailExist = await this.userModel.findOne({ email }as any);
        if (!emailExist) throw new AppError("User not found", 400);
       const token = jwt.sign({ _id: emailExist._id},"fam@123")
       res.status(200).json({ message: "User signed in successfully", token });
    }
    profile = async (req: Request, res: Response, next: NextFunction) => {
        res.status(200).json({ message: "User profile", user: req.user });
    }
    test = async (req: Request, res: Response, next: NextFunction) => {
        const {fileName,ContentType}= req.body;
        const {url,Key} = await this.S3Service.createPreSignedUrl({
            ContentType,
            fileName,

            
            path:"attachment"
        })
        res.status(200).json({ Key, url });

    }
    

        

}
export  default new AuthService();
