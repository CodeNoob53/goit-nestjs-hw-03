/** Верхня межа цілих чисел у запитах: їхні добутки лишаються точними. */
export const MAX_INTEGER = 2_147_483_647;

/** Опції `@Prop` для обов'язкового цілого додатного числа. */
export const positiveInteger = {
  type: Number,
  required: true,
  min: 1,
  validate: {
    validator: Number.isInteger,
    message: '{PATH} має бути цілим числом',
  },
};
