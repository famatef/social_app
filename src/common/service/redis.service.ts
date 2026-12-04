import redisService from "../../DB/redis.connection";

type RedisValue = string | number | boolean | object | null;

interface SetValueOptions {
    key: string;
    value: RedisValue;
    ttl?: number;
}

interface ExpireOptions {
    key: string;
    ttl: number;
}

export const setValue = async ({ key, value, ttl }: SetValueOptions) => {
    return redisService.setValue({ key, value: typeof value === "string" ? value : JSON.stringify(value), ttl: ttl! });
};

export const update = async ({ key, value, ttl }: SetValueOptions) => {
    return redisService.update({ key, value: typeof value === "string" ? value : JSON.stringify(value), ttl: ttl! });
};

export const getValue = async (key: string) => redisService.getValue(key);

export const ttl = async (key: string) => redisService.ttl(key);

export const exists = async (key: string) => redisService.exists(key);

export const expire = async ({ key, ttl }: ExpireOptions) => redisService.expire({ key, ttl });

export const delKey = async (key: string) => redisService.delKey(key);

export const keys = async (pattern: string) => redisService.keys(pattern);

export const incr = async (key: string) => redisService.incr(key);
