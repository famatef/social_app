import * as z from "zod";
import {GenderEnum} from "../../common/enum/user.enum"
import {generalRules} from "../../common/utils/generalRules";
import {AllowEnum, AvailabilityEnum} from "../../common/enum/post.enum"
export const createPostSchema ={
    body:z.strictObject({
        content:z.string().trim().optional(),
        attachments:z.array(z.unknown()).optional(),
        email:z.string().email(),
        password:z.string().regex(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
        cpassword:z.string(),
        gender:z.enum(GenderEnum).default(GenderEnum.Male),
        phone:z.string()
}).superRefine((arg,ctx)=>{
        if(arg.password !== arg.cpassword){
            ctx.addIssue({
                code:"custom",
                message:"Password and confirm password do not match",
                path:["cpassword"]
            })
        }
    })
}
export const updatePostSchema ={
     body:z.strictObject({
        content:z.string().trim().min(1).optional(),
        attachments:z.array(generalRules.id).optional(),
        allowComment:z.enum(AllowEnum).default(AllowEnum.allow),
        availability:z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
        tags:z.array(generalRules.id).optional(),
        removeTags:z.array(generalRules.id).optional(),
        removeFiles:z.array(z.string()).optional()
    }).superRefine((args,ctx)=>{
        if(!args.content && !args.attachments?.length){
            ctx.addIssue({
                code:"custom",
                message:"Content and attachments cannot be empty",
                path:["content"]
            })
        }
    })
}
        