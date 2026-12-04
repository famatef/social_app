import type {ProjectionType,UpdateQuery} from "mongoose"
import type { PopulateOptions } from "mongoose"
import type { QueryOptions } from "mongoose"
import type { QueryFilter,Types } from "mongoose"
import type { Model } from "mongoose"
import { postModel, type IPost } from "../models/post.model"
import { DBRepository } from "./db.repository"

class PostRepository extends DBRepository<IPost> {
    constructor(public readonly model: Model<IPost> = postModel) {
        super(postModel)
    }
}
export default new PostRepository()