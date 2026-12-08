import mongoose, {Types} from "mongoose"
import { strict } from "node:assert"
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum"

export interface IPost {
    content: string,
    attachments:string[],
    folderId:string,
    createdBy:Types.ObjectId,
    tags?:Types.ObjectId[],

    likes?:Types.ObjectId[],
    allowComment?:AllowEnum,
    availability?:AvailabilityEnum
}
const PostSchema = new mongoose.Schema<IPost>({
    content:{type:String, trim:true, required:function(this: IPost){return !this.attachments.length}},
    attachments:[String],
    folderId:{type:String, trim:true, required:true},
    createdBy:{type:Types.ObjectId,ref:"User",required:true},

    tags:[{type:Types.ObjectId, ref:"User", required:true}],
    likes:[{type:Types.ObjectId,ref:"User",required:true}],
    allowComment:{type:String,enum:AllowEnum,default:AllowEnum.allow},
    availability:{type:String,enum:AvailabilityEnum,default:AvailabilityEnum.public}
    
},{
    timestamps:true,
    strictQuery:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true}
})
PostSchema.virtual("comments",{
    ref:"Comment",
    localField:"_id",
    foreignField:"postId"
})
export const postModel = mongoose.model<IPost>("Post",PostSchema)
