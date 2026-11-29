// Fixture SIMULADA — não representa consulta real nem contém dados de cliente.
export const simplesApiAutomobileFixture = Object.freeze({
  plate: 'ABC1D23',
  vehicle_info: { brand: 'VOLKSWAGEN', model: 'GOL', version: '1.0 MPI TOTALFLEX', year: 2020, model_year: 2021, color: 'BRANCO', fuel: 'FLEX', vehicle_type: 'AUTOMOVEL', species: 'PASSAGEIRO', passenger_capacity: 5, engine_cc: 1000, axles: 2, city: 'SAO PAULO', state: 'SP', origin: 'NACIONAL' },
  fipe: { code: '005490-9', specs: { power_cv: { GASOLINE: 77, ETHANOL: 84 } } },
})

export const simplesApiMissingFipeFixture = Object.freeze({ plate: 'ABC1234', vehicle_info: { brand: 'MARCA', model: 'MODELO', fuel: 'DIESEL', vehicle_type: 'CAMINHAO', state: 'SP' } })
