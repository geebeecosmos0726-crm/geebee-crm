export type OrderDiscount = { orderDiscountPercent?: number; orderDiscountAmount?: number };

type PricedLine = { quantity: number; unitPrice: number; discountPercent?: number };

export const isDiscountPercent = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100;
export const discountPercent = (value = 0) => isDiscountPercent(value) ? value : 0;
export const isDiscountAmount = (value: number) => value >= 0 && Number.isSafeInteger(Math.round(value * 100));
export const roundOrderMoney = (amount: number) => Math.round((amount + amount * Number.EPSILON) * 100) / 100;
export const orderLineTotal = (line: PricedLine) => {
  const gross = line.quantity * line.unitPrice;
  const percent = discountPercent(line.discountPercent);
  return percent ? roundOrderMoney(gross * (100 - percent) / 100) : gross;
};
export const orderPricing = (lines: PricedLine[], discount: OrderDiscount = {}) => {
  const gross = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const lineTotal = lines.reduce((sum, line) => sum + orderLineTotal(line), 0);
  const fixed = discount.orderDiscountAmount;
  const percent = fixed === undefined ? discountPercent(discount.orderDiscountPercent) : 0;
  const fixedAmount = fixed !== undefined && isDiscountAmount(fixed) ? roundOrderMoney(fixed) : 0;
  const discounted = fixedAmount > 0 || percent > 0 || lines.some((line) => discountPercent(line.discountPercent) > 0);
  const subtotal = discounted ? roundOrderMoney(gross) : gross;
  const afterProductDiscounts = discounted ? roundOrderMoney(lineTotal) : lineTotal;
  const productDiscount = roundOrderMoney(subtotal - afterProductDiscounts);
  const orderDiscount = fixed === undefined
    ? roundOrderMoney(afterProductDiscounts * percent / 100)
    : Math.min(fixedAmount, Math.max(0, afterProductDiscounts));
  const total = discounted ? roundOrderMoney(afterProductDiscounts - orderDiscount) : afterProductDiscounts;
  return { subtotal, productDiscount, orderDiscount, total };
};
