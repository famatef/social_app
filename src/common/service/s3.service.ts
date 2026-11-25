import path from "node:path"
import { StoreEnum } from "../enum/multer.enum"
import { S3Client, PutObjectCommand, ObjectCannedACL, GetObjectCommand, ListObjectsV2Command, DeleteObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { randomUUID } from 'crypto'
import { AWS_REGION,AWS_BUCKET_NAME,AWS_ACCESS_KEY,AWS_SECRET_ACCESS_KEY } from "../../config/config.service"
import { createReadStream } from "node:fs"
import { kMaxLength } from "node:buffer"

export class  S3Service{
    private readonly client:S3Client
    constructor(){
        this.client = new S3Client({
            region: AWS_REGION,
             credentials: {
                accessKeyId: AWS_ACCESS_KEY,
                secretAccessKey: AWS_SECRET_ACCESS_KEY
            }
         })
    }
     async uploadFile({
        ACL=ObjectCannedACL.private,
        path ="General",
        file,
        store_type=StoreEnum.memory
    }:{
        ACL?:ObjectCannedACL,
        path?:string,
        file:Express.Multer.File,
        store_type?:typeof StoreEnum[keyof typeof StoreEnum]
    }){
        const command = new PutObjectCommand({
            Bucket: AWS_BUCKET_NAME,
            ACL,
            Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
            Body:store_type === StoreEnum.memory  ? file.buffer : createReadStream(file.path),
            ContentType: file.mimetype


            

    })
    await this.client.send(command)
    return command.input.Key
    }
    async uploadLargeFile({
        ACL=ObjectCannedACL.private,
        path ="General",
        file,
        store_type=StoreEnum.memory
    }:{ACL?:ObjectCannedACL,
        path?:string,
        file:Express.Multer.File,
        store_type?:typeof StoreEnum[keyof typeof StoreEnum]
    }){
        const command = new Upload({
            client: this.client,
            params:{
                Bucket: AWS_BUCKET_NAME,
                ACL,
                Key: `social_media_app/${path}/${randomUUID()}__${file.originalname}`,
                Body:store_type === StoreEnum.memory  ? file.buffer : createReadStream(file.path),
                ContentType: file.mimetype
            }
    })
    const result = await command.done()
    return result.Key
}
  async uploadFiles({
        ACL=ObjectCannedACL.private,
        path ="General",
        files,
        store_type=StoreEnum.disk,
        isLarge=false
    }:{
        ACL?:ObjectCannedACL,
        path?:string,
        files:Express.Multer.File[],
        store_type?:typeof StoreEnum[keyof typeof StoreEnum],
        isLarge?:boolean
    }){
        let keys
        if(isLarge){
            keys = await Promise.all(files.map((file)=>{
                return this.uploadLargeFile({
                    ACL,
                    path,
                    file,
                    store_type
                })
            }))
        }else{
            keys = await Promise.all(files.map((file)=>{
                return this.uploadFile({
                    ACL,
                    path,
                    file,
                    store_type
                })
            }))
        }
        return keys
    }
    async getFile(Key:string){
        const command = new GetObjectCommand({
            Key,
            Bucket:AWS_BUCKET_NAME
        })
        return await this.client.send(command)
    }
     async getFiles(folderName:string){
        const command = new ListObjectsV2Command({
           Prefix:`social_media_app/${folderName}/` ,
            Bucket:AWS_BUCKET_NAME
        })
        return await this.client.send(command)
    }
    
    async createPreSignedUrl({
        path,
        ContentType,
        fileName
    }:{
        path:string,
        ContentType:string,
        fileName:string
    }){
        const Key = `social_media_app/${path}/${randomUUID()}__${fileName}`
        const command = new PutObjectCommand({
            Bucket: AWS_BUCKET_NAME,
            Key,
            ContentType
        })
        const url = await getSignedUrl(this.client,command,{expiresIn: 60*5})
        return {url, Key}
    }
    async getPreSignedUrl({
    key,
    expiresIn=60,
    download
}:{
    key:string,
    expiresIn?:number,
    download?:string|undefined
}) {
    const command = new GetObjectCommand({
        Key: key,
        Bucket: AWS_BUCKET_NAME,
    
        ResponseContentDisposition: download ? `attachment; filename=${download}` : undefined
    })
    const url = await getSignedUrl(this.client,command,{expiresIn})
    return url
}
async deleteFile(key:string){
    const command = new DeleteObjectCommand({
        Key: key,
        Bucket:AWS_BUCKET_NAME
    })
    return await this.client.send(command)
}
async deleteFiles(keys:string[]){
    const command = new DeleteObjectsCommand({
        Bucket: AWS_BUCKET_NAME,
        Delete: {
            Objects: keys.map((key) => ({ Key: key }))
        }
    })
    return await this.client.send(command)
}
async deleteFolder(folderName:string){
    const { Contents } = await this.getFiles(folderName)
    const mappedData = Contents?.map((k) => {
        return k.Key
    })
        

    
    return await this.deleteFiles(mappedData as string[])
}
}


