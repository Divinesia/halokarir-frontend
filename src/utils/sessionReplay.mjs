// A failed request may only be retried under the account that initiated it.
export function sameRequestOwner(ownerId,user){return ownerId!=null&&user?.id!=null&&String(ownerId)===String(user.id);}
