import multer  from 'multer';
import type{Request} from 'express';
import {tmpdir} from "node:os"
import { AppError } from '../utils/globalErrorHandling';
import { MulterEnum, StoreEnum } from '../enum/multer.enum'
const multerCloud = ({customTypes=MulterEnum.image,store_type=StoreEnum.memory}:{
    customTypes?:string[],
    
    store_type?: typeof StoreEnum[keyof typeof StoreEnum]
})=>{
    const storage = store_type === StoreEnum.memory?multer.memoryStorage():
    multer.diskStorage({
        destination:tmpdir(),
        filename:(req, file, cb)=>{
            cb(null,Date.now()+"-"+Math.random()+"-"+file.originalname)
        }
    })
    function fileFilter(req:Request, file:Express.Multer.File, cb:multer.FileFilterCallback){  
        if(customTypes?.includes(file.mimetype)){
            cb(null, true)
            }else{
                cb(new AppError('Invalid file type', 400))

    } 
    }
    const upload = multer({  storage, fileFilter })
    return upload
}
export default multerCloud