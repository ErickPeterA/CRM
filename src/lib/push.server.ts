import * as webpush from "web-push";
import { query } from "./db.server";

type PushPayload={title:string;body:string;url:string;tag?:string};

function configure(){const publicKey=process.env.VAPID_PUBLIC_KEY,privateKey=process.env.VAPID_PRIVATE_KEY,subject=process.env.VAPID_SUBJECT??"mailto:admin@resulta.com.br";if(!publicKey||!privateKey)return false;webpush.setVapidDetails(subject,publicKey,privateKey);return true}
export function getVapidPublicKey(){return process.env.VAPID_PUBLIC_KEY??""}
export async function sendPushToUsers(userIds:string[],payload:PushPayload){if(!configure()||!userIds.length)return{sent:0,disabled:true};const subscriptions=(await query<{id:string;endpoint:string;p256dh:string;auth:string}>("select id,endpoint,p256dh,auth from user_push_subscriptions where user_id=any($1::uuid[])",[userIds])).rows;let sent=0;for(const sub of subscriptions){try{await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},JSON.stringify(payload));sent++;await query("update user_push_subscriptions set last_used_at=now() where id=$1",[sub.id])}catch(error){const status=(error as{statusCode?:number}).statusCode;if(status===404||status===410)await query("delete from user_push_subscriptions where id=$1",[sub.id])}}return{sent,disabled:false}}

