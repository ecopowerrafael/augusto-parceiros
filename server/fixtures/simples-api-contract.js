// Fixture SIMULADA — não representa consulta real nem contém dados de cliente.
export const simplesApiAutomobileFixture = Object.freeze({
  plate: 'ABC1D23',
  vehicle_info: { brand: 'VOLKSWAGEN', model: 'GOL', version: '1.0 MPI TOTALFLEX', year: 2020, model_year: 2021, color: 'BRANCO', fuel: 'FLEX', vehicle_type: 'AUTOMOVEL', species: 'PASSAGEIRO', passenger_capacity: 5, engine_cc: 1000, axles: 2, city: 'SAO PAULO', state: 'SP', origin: 'NACIONAL' },
  fipe: { code: '005490-9', specs: { power_cv: { GASOLINE: 77, ETHANOL: 84 } } },
})

export const simplesApiMissingFipeFixture = Object.freeze({ plate: 'ABC1234', vehicle_info: { brand: 'MARCA', model: 'MODELO', fuel: 'DIESEL', vehicle_type: 'CAMINHAO', state: 'SP' } })

export const simplesApiDirectTechnicalFixture = Object.freeze({ plate: 'DEF1G23', vehicle_info: { fuel: 'Gasolina', engine_cc: 2000, power_cv: 150, vehicle_type: 'AUTOMOVEL' }, fipe: { specs: { power_cv: { ETHANOL: 999 } } } })

export const simplesApiExactFipePowerFixture = Object.freeze({ plate: 'EVL5171', vehicle_info: { fuel: 'Gasolina', engine_cc: 3342 }, fipe: { level: 'exact', specs: { power_cv: { gasolina: 265 } } } })
export const simplesApiFlexAmbiguousPowerFixture = Object.freeze({ plate: 'ABC1D23', vehicle_info: { fuel: 'Flex', engine_cc: 1600 }, fipe: { level: 'exact', specs: { power_cv: { gasolina: 100, alcool: 105 } } } })
export const simplesApiProbablePowerFixture = Object.freeze({ plate: 'ABC1D23', vehicle_info: { fuel: 'Gasolina', engine_cc: 1600 }, fipe: { level: 'probable', specs: { power_cv: { gasolina: 100 } } } })
export const simplesApiVisualIdentityFixture = Object.freeze({ plate: 'ABC1D23', vehicle_info: { brand: 'FIAT', model: 'ARGO', version: '1,4 FIRE', year: 2022, model_year: 2023, color: 'PRATA', fuel: 'Gasolina' }, fipe: { level: 'exact', specs: { transmission: 'automatico' } } })
