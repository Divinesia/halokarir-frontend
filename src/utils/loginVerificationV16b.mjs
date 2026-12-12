export function loginVerification(data){
 const isTotp=data?.status==='require_authenticator'&&data.requiresAuthenticator!==false&&(!data.verificationMethod||data.verificationMethod==='AUTHENTICATOR')&&typeof data.challenge==='string'&&/^[a-f0-9]{64}$/.test(data.challenge);
 const isEmail=data?.status==='require_otp'&&data.requiresAuthenticator!==true&&(!data.verificationMethod||data.verificationMethod==='EMAIL_OTP')&&!data.challenge;
 return isTotp?'AUTHENTICATOR':isEmail?'EMAIL_OTP':null;
}
