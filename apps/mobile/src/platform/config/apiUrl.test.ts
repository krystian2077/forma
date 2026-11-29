import { apiUrl } from './apiUrl';

describe('the address of the API', () => {
  it('prefers the configured one', () => {
    const configured = 'https://api.example';
    expect(apiUrl({ configured, devServer: '10.0.0.2:8081' })).toBe(configured);
  });

  it.each([
    ['10.0.0.2:8081', 'http://10.0.0.2:8000'],
    ['localhost:8081', 'http://localhost:8000'],
    ['abc.exp.direct', undefined],
    [undefined, undefined],
  ])('follows the development server %s', (devServer, expected) => {
    expect(apiUrl({ configured: '', devServer })).toBe(expected);
  });
});
