export type AdminUserProfile = { uid:string; displayName?:string; email?:string; role:'admin'|'user' };
export type AdminProduct = { id:string; name:string; category:string; price:number; oldPrice?:number; stock?:number; image?:string; description?:string };
export type AdminOrder = { id:string; userId:string; total:number; status:string; paymentMethod?:string; paymentStatus?:string };
