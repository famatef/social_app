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
import id from "zod/v4/locales/id.js";
import { success } from "zod";
import { successResponse } from "../../common/utils/success.response";


import { EventEmitter } from "node:events";
import { compare, hash } from "bcrypt";
import { generate_otp, sendEmail } from "../../common/service/sendEmail";

enum EventEnum {
    confirmEmail = "confirmEmail",
}

const emailTemplate = (otp: string) => `<p>Your confirmation code is: <strong>${otp}</strong></p>`;


class AuthService {
    private readonly eventEmitter = new EventEmitter();
    private readonly _userRepo = new UserRepository()
    private readonly userModel =userModel
    private readonly S3Service = new S3Service();
    constructor() {
        
    }
    signUp = async (req: Request, res: Response, next: NextFunction) => {
        let {fName,lName,email,password,phone,gender}= req.body;
        if (await this._userRepo.findOne({ filter: { email }, options: {} })){
            throw new AppError("User already exist", 400);
       }
       const otp = generate_otp();
       const otpHashed = await hash(otp, 12);
       await this._userRepo.create({
           fName, lName, email, password, phone, gender,
           age: req.body.age,
           isConfirmed: false,
           isDeleted: false,
           // Store the hashed code until email confirmation is implemented.
           // @ts-expect-error temporary field not yet present in IUser schema
           confirmEmailOtp: otpHashed,
       });

       this.eventEmitter.once(EventEnum.confirmEmail, async () => {
           const emailSent = await sendEmail({
               to: email,
               subject: "Email Verification",
               html: emailTemplate(otp),
           });
           if (!emailSent) throw new AppError("Email not sent", 400);
       });
       this.eventEmitter.emit(EventEnum.confirmEmail);

       return res.status(201).json({ message: "User created. Check your email for the confirmation code." });

    }
    signIn = successResponse(
        async (req: Request, res: Response, next: NextFunction) => {
            const { email, password } = req.body;
            const user = await this._userRepo.findOne({ filter: { email }, options: {} });

            if (!user) {
                throw new AppError("User not found", 400);
            }
            if (!(await compare(password, user.password))) {
                throw new AppError("Password incorrect", 400);
            }

            const access_token = jwt.sign({ id: user._id }, "fam@123", {
                expiresIn: "1d",
            });
            const refresh_token = jwt.sign({ id: user._id }, "fam@123", {
                expiresIn: "1d",
            });

            return { access_token, refresh_token };
        }
    );
    


   
    profile = async (req: Request, res: Response, next: NextFunction) => {
        res.status(200).json({ message: "User profile", user: req.user });
    }
    upload = async (req: Request, res: Response, next: NextFunction) => {
        const user = req.user as HydratedDocument<IUser> | undefined;
        if (!user) {
            throw new AppError("Unauthorized", 401);
        }
        const {fileName,ContentType}= req.body;
        const {url} = await this.S3Service.createPreSignedUrl({
            ContentType,
            fileName,

            
            path:`${user._id}/attachment`
        })
        
    
        return {data:url}

    }
    

        

}
export  default new AuthService();
