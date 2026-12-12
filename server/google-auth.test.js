import { describe,expect,it,vi } from 'vitest'
import { clientRegistrationSchema,googleRegistrationSchemas,verifyPassword } from './auth.js'
import { validateGoogleToken } from './google-auth.js'

const terms={acceptTerms:true,privacyAcknowledgement:true}
const client={...terms,name:'Pessoa Exemplo',email:'client@example.org',password:'7aD95x',passwordConfirmation:'7aD95x'}
const claims={email:client.email,sub:'10001',iss:'accounts.google.com',aud:'client',exp:Math.floor(Date.now()/1000)+300,email_verified:true,nonce:'nonce'}
describe('cadastro simplificado',()=>{
  it('permite CPF e telefone ausentes, conserva validação e não concede perfil por parâmetro',async()=>{
    const registered=clientRegistrationSchema.parse({...client,role:'ADMINISTRATOR'})
    expect(registered).not.toHaveProperty('role')
    expect(registered).not.toHaveProperty('cpf')
    expect(clientRegistrationSchema.safeParse({...client,cpf:'12345678900'}).success).toBe(false)
    expect(clientRegistrationSchema.parse({...client,cpf:'529.982.247-25'}).cpf).toBe('52998224725')
    expect(clientRegistrationSchema.safeParse({...client,password:undefined}).success).toBe(false)
    expect(await verifyPassword('test',null)).toBe(false)
  })
  it('exige consentimento e os requisitos comerciais mesmo no cadastro Google',()=>{
    const input={name:client.name,email:client.email,...terms}
    expect(googleRegistrationSchemas.client.parse({...input,password:'injected'})).toEqual(input)
    for(const field of Object.keys(terms))expect(googleRegistrationSchemas.client.safeParse({...input,[field]:false}).success).toBe(false)
    for(const profile of ['partner','representative'])expect(googleRegistrationSchemas[profile].safeParse(input).success).toBe(false)
  })
})
describe('identidade Google',()=>{
  const verify=payload=>validateGoogleToken('jwt','nonce','client',{verifyIdToken:async()=>({getPayload:()=>payload})})
  it.each([{email_verified:false},{iss:'other'},{aud:'other'},{nonce:'other'},{sub:''},{exp:1},{exp:undefined}])('recusa declarações incompatíveis %o',async fields=>{
    await expect(verify({...claims,...fields})).rejects.toMatchObject({publicCode:'GOOGLE_INVALID'})
  })
  it.each([
    ['person@Gmail.com',undefined,true],
    ['person@example.org','example.org',true],
    ['person@gmail.com.example.org',undefined,false],
    ['person@example.org',undefined,false],
  ])('determina autoridade a partir do token assinado %s %s',async(email,hd,expected)=>{
    expect((await verify({...claims,email,hd,authoritative:true})).authoritative).toBe(expected)
  })
  it('limita a saída e não repassa exceções do provedor',async()=>{
    const verifier={verifyIdToken:vi.fn().mockRejectedValue(new Error('sensitive-jwt'))}
    await expect(validateGoogleToken('jwt','nonce','client',verifier)).rejects.toThrow(/^GOOGLE_INVALID$/)
    expect(verifier.verifyIdToken).toHaveBeenCalledWith({idToken:'jwt',audience:'client'})
    expect(await verify({...claims,name:client.name,role:'ADMINISTRATOR'})).toEqual({name:client.name,email:client.email,sub:'10001',authoritative:false})
  })
})
