import * as z from "zod";
import { generalRules } from "../../common/utils/generalRules";

export const createCommentSchema = {
    body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        postId: generalRules.id,
        tags: z.array(generalRules.id).optional()
    }).superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                origin: ["content"]
            });
        }

        if (args.tags?.length) {
            const uniqueTags = new Set(args.tags);
            if (args.tags.length !== uniqueTags.size) {
                ctx.addIssue({
                    code: "custom",
                    message: "tags must be unique",
                    origin: ["tags"]
                });
            }
        }
    })
};

export const createReplyCommentSchema = {
    body: z.strictObject({
        content: z.string().trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        tags: z.array(generalRules.id).optional(),
    }).superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                path: ["content"],
            });
        }
    }),
};
