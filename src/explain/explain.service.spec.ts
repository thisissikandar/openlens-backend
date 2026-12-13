import { containsOnlySuppliedNumbers } from './explain.service.js';
describe('explanation output guard', () => {
  it('accepts values present in the analysis and rejects invented numeric literals', () => {
    const input = { legs: [{ strike: 22500, premium: 130.5 }], results: { maxLoss: 'Unlimited' } };
    expect(containsOnlySuppliedNumbers('The strike is 22,500 and premium is 130.5.', input)).toBe(true);
    expect(containsOnlySuppliedNumbers('You have 80% probability.', input)).toBe(false);
  });
});
