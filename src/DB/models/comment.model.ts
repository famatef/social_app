import mongoose, { Types } from "mongoose";
import { trim } from "zod";
export interface IComment {
    content  : string,
    attatchments:String[],
    folderId:string,
    createdBy:Types.ObjectId,
    postId:Types.ObjectId,
    foldId:string,
    tags:Types.ObjectId[],
    likes:Types.ObjectId[],
}
const CommnetSchema = new mongoose.Schema<IComment>({
    content:{
        type:String,
        required:function(this: IComment){
            return !this?.attatchments?.length;
        },
        trim:true,
    },
    attatchments:[String],
    folderId:{type:String,trim:true},
    createdBy:{type:Types.ObjectId,ref:"User",required:true},
    postId:{type:Types.ObjectId,ref:"Post",required:true},
    tags:[{type:Types.ObjectId,ref:"User"}],
    likes:[{type:Types.ObjectId,ref:"User"}],
},{
    timestamps:true,
    strictQuery:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true}
})
CommnetSchema.virtual("replies",{
    ref:"Comment",
    localField:"_id",
    foreignField:"commentId"
})

export const CommentModel = mongoose.model<IComment>("Comment",CommnetSchema)
