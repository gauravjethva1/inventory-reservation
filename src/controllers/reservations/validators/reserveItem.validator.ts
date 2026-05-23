import * as yup from 'yup'

export const reserveItemSchema = yup.object({
  body: yup.object({
    userId: yup
      .number()
      .required('userId is required')
      .positive('userId must be a positive number')
      .integer('userId must be an integer'),
    itemId: yup
      .number()
      .required('itemId is required')
      .positive('itemId must be a positive number')
      .integer('itemId must be an integer'),
    quantity: yup
      .number()
      .required('quantity is required')
      .positive('quantity must be a positive number')
      .integer('quantity must be an integer')
  })
})
