import type { Request } from 'express';
import type { HydratedDocument } from 'mongoose';
import { AvailabilityEnum } from '../enum/post.enum';
import type { IUser } from '../../DB/models/user.model';

export const postAvailability = (req: Request) => {
    const user = req.user as HydratedDocument<IUser> | undefined;

    return [
        { availability: AvailabilityEnum.public },
        ...(user ? [
            { availability: AvailabilityEnum.onlyMe, createdBy: user._id },
            { availability: AvailabilityEnum.friends, createdBy: { $in: [...user.friends, user._id] } },
            { tags: { $in: [user._id] } },
        ] : []),
    ];
};
