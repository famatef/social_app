import { type NextFunction, type Request, type Response } from "express"
import { Types, type HydratedDocument } from "mongoose"
import { AppError } from "../../common/utils/globalErrorHandling"
import { S3Service } from "../../common/service/s3.service"
import userRepository from "../../DB/repositories/user.repositories"
import { successResponse } from "../../common/utils/success.response"
import { randomUUID } from "node:crypto"
import postRepository from "../../DB/repositories/post.repository"
import { AvailabilityEnum } from "../../common/enum/post.enum"
import fi from "zod/v4/locales/fi.js"
import { postAvailability } from "../../common/utils/post.avaliability"
import type { UpdateQuery } from "mongoose"
import type { IPost } from "../../DB/models/post.model"
import { CommentRepository } from "../../DB/repositories/comment.repository"




class PostService {
    private readonly _userRepo = userRepository
    private readonly _postRepo = postRepository
    private readonly s3Service = new S3Service()
    private readonly _commentRepo =new CommentRepository()
    constructor(){

    }

    updatePost = successResponse(async (req: Request, res: Response, _next: NextFunction) => {
        const { postId } = req.params
        const { content, tags, allowComment, availability, removeFiles, removeTags } = req.body
        const userId = (req.user as HydratedDocument<NonNullable<typeof req.user>>)._id
        const post = await this._postRepo.findOne({
            filter: { _id: postId, createdBy: userId },
            options: {}
        })

        if (!post) throw new AppError("Post not found", 404)

        if (removeFiles?.length) {
            const invalidFiles = removeFiles.filter((file: string) => !post.attachments?.includes(file))
            if (invalidFiles.length) throw new AppError("Invalid files to remove", 400)

            await this.s3Service.deleteFiles(removeFiles)
            post.attachments = post.attachments?.filter((key: string) => !removeFiles.includes(key)) ?? []
        }

        const updatedTags = new Set(post.tags?.map((id) => id.toString()) ?? [])
        removeTags?.forEach((element: string) => updatedTags.delete(element))

        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: { _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) } },
                options: {}
            })
            if (users.length !== new Set(tags).size) throw new AppError("Invalid tags", 400)

            for (const user of users) {
                if (userId.toString() === user._id.toString()) throw new AppError("You cannot tag yourself", 400)

                updatedTags.add(user._id.toString())
            }
        }

        post.tags = [...updatedTags].map((id) => new Types.ObjectId(id))

        if (req.files?.length) {
            const folderId = randomUUID()
            const uploadedKeys = await this.s3Service.uploadFiles({
                files: req.files as Express.Multer.File[],
                path: `users/${userId.toString()}/posts/${folderId}`
            })
            const urls = (uploadedKeys ?? []).filter((key): key is string => typeof key === "string" && Boolean(key))
            post.attachments = [...(post.attachments ?? []), ...urls]
        }

        if (availability !== undefined) post.availability = availability
        if (allowComment !== undefined) post.allowComment = allowComment
        if (content !== undefined) post.content = content

        await post.save()
        return {
            data: {
                post,
                statusCode: 200
            }
        }
    })

    createPost = successResponse(async (req: Request, res: Response, _next: NextFunction) => {
        const { content, tags, allowComment, availability } = req.body
        const userId = (req.user as HydratedDocument<NonNullable<typeof req.user>>)._id
        const tagIds = Array.isArray(tags) ? tags as string[] : []

        if (tagIds.length) {
            const users = await this._userRepo.find({
                filter: { _id: { $in: tagIds } },
                options: {}
            })
            if (users.length !== new Set(tagIds).size) throw new AppError("Invalid tags", 400)
            if (tagIds.includes(userId.toString())) throw new AppError("You cannot tag yourself", 400)
        }

        const folderId = randomUUID()
        const uploadedKeys = req.files?.length
            ? await this.s3Service.uploadFiles({
                files: req.files as Express.Multer.File[],
                path: `users/${userId.toString()}/posts/${folderId}`
            })
            : []
        const attachments = (uploadedKeys ?? []).filter((key): key is string => typeof key === "string" && Boolean(key))

        try {
            const createdPosts = await this._postRepo.create({
                content,
                tags: tagIds.map((id) => new Types.ObjectId(id)),
                allowComment,
                availability,
                folderId,
                attachments,
                createdBy: userId
            })
            const post = createdPosts[0]
            if (!post) throw new AppError("Post creation failed", 500)
            return res.status(201).json({ message: "Post created successfully", post })
        } catch (error) {
            if (attachments.length) await this.s3Service.deleteFiles(attachments)
            throw error
        }
    })

    getPosts = successResponse(async (req: Request, res: Response, _next: NextFunction) => {
        const userId = (req.user as HydratedDocument<NonNullable<typeof req.user>>)._id
        const posts = await this._postRepo.find({
            filter: {
                $or: [
                    { availability: AvailabilityEnum.onlyMe, createdBy: userId },
                    { availability: AvailabilityEnum.friends, createdBy: { $in: [...(req.user?.friends || []), userId] } },
                    { tags: { $in: [userId] } }
                ]
            },
            options: {
                populate:[
                    {
                        path:"comments",
                        match:{commentId:{$exists:false}},
                        populate:[
                            {
                                path:"replies"
                            }

                        ]
                    }
                ]
            }
        })
        

        return {
            data: posts,
            statusCode: 200
        }
    })

    likePost = successResponse(async (req: Request, res: Response, _next: NextFunction) => {
        const { postId } = req.params
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId
            },
            options: {}
        })
        if(!post) throw new AppError("Post not found", 404)
        const userId = (req.user as HydratedDocument<NonNullable<typeof req.user>>)._id
        const isLike = post.likes?.some((id) => id.toString() === userId.toString()) ?? false
        const updateQuery = isLike ?
           {$pull:{likes: userId}}
           : {$addToSet:{likes: userId}}
        const data = await this._postRepo.findOneAndUpdate({
            filter: {
                _id: postId
            },
            update: updateQuery
        })
        return {
            message: isLike ? "Post unliked" : "Post liked",
            data,
            statusCode: 200
        }
    })
        
    
        
        
    



}

export default new PostService()
