import * as yup from "yup";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalHttpUrl = yup
  .string()
  .trim()
  .test(
    "valid-http-url",
    "Must be a valid http:// or https:// URL",
    (val) => !val || /^https?:\/\/.+/i.test(val)
  );

const optionalReceiptUrl = yup
  .string()
  .trim()
  .max(700000, "Receipt payload too large; keep under 400 KB or use a URL")
  .test(
    "valid-receipt-url",
    "Receipt must be an http(s) URL or uploaded photo/PDF",
    (val) => !val || /^(https?:\/\/.+|data:(image\/|application\/pdf).+)/i.test(val)
  );

export function validateWithYupSync(schema, data) {
  try {
    const value = schema.validateSync(data, {
      abortEarly: false,
      stripUnknown: false,
    });
    return { valid: true, value, errors: {}, firstMessage: "" };
  } catch (err) {
    const errors = {};
    if (Array.isArray(err?.inner) && err.inner.length > 0) {
      for (const issue of err.inner) {
        if (issue.path && !errors[issue.path]) {
          errors[issue.path] = issue.message;
        }
      }
    } else if (err?.path) {
      errors[err.path] = err.message;
    } else {
      errors._form = err?.message || "Please check all highlighted inputs";
    }
    return {
      valid: false,
      value: data,
      errors,
      firstMessage: Object.values(errors)[0] || "Please check your inputs",
    };
  }
}

export async function validateWithYup(schema, data) {
  try {
    const value = await schema.validate(data, {
      abortEarly: false,
      stripUnknown: false,
    });
    return { valid: true, value, errors: {} };
  } catch (err) {
    const errors = {};
    if (Array.isArray(err?.inner) && err.inner.length > 0) {
      for (const issue of err.inner) {
        if (issue.path && !errors[issue.path]) {
          errors[issue.path] = issue.message;
        }
      }
    } else if (err?.path) {
      errors[err.path] = err.message;
    } else {
      errors._form = err?.message || "Please check all highlighted inputs";
    }
    return {
      valid: false,
      value: data,
      errors,
      firstMessage: Object.values(errors)[0] || "Please check your inputs",
    };
  }
}

export const loginFormSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email("Enter a valid work email address")
    .required("Work email is required"),
  password: yup
    .string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

export const forgotPasswordFormSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email("Enter a valid registered email address")
    .required("Work email is required"),
});

export const bookingFormSchema = yup
  .object({
    guestName: yup
      .string()
      .trim()
      .min(2, "Guest full name is required")
      .required("Guest full name is required"),
    guestPhone: yup
      .string()
      .trim()
      .min(6, "Guest contact phone is required")
      .required("Guest contact phone is required"),
    guestEmail: yup
      .string()
      .trim()
      .test(
        "email-or-empty",
        "Enter a valid guest email",
        (val) => !val || yup.string().email().isValidSync(val)
      ),
    roomId: yup.string().trim().required("Select a room category"),
    roomNumber: yup.string().trim().required("Select or enter a room number"),
    checkInDate: yup
      .string()
      .matches(ISO_DATE_REGEX, "Valid check-in date is required")
      .required("Check-in date is required"),
    checkOutDate: yup
      .string()
      .matches(ISO_DATE_REGEX, "Valid check-out date is required")
      .required("Check-out date is required"),
    guestsCount: yup
      .number()
      .typeError("Enter a valid guest count")
      .integer()
      .min(1, "Minimum 1 guest")
      .max(12)
      .required(),
    paymentMethod: yup
      .string()
      .oneOf(["Cash", "Online"], "Select Cash or Online")
      .required("Select payment method"),
  })
  .test(
    "checkout-not-before-checkin",
    "Check-out date must be on or after check-in",
    (val) => {
      if (!val?.checkInDate || !val?.checkOutDate) return true;
      return val.checkOutDate >= val.checkInDate;
    }
  );

export const bookingDetailsEditSchema = yup.object({
  guestName: yup
    .string()
    .trim()
    .min(2, "Guest name cannot be empty")
    .required("Guest name is required"),
  guestPhone: yup.string().trim(),
  roomNumber: yup.string().trim().min(1, "Room number cannot be empty"),
  checkInDate: yup
    .string()
    .matches(ISO_DATE_REGEX, "Check-in must be YYYY-MM-DD")
    .required("Check-in date is required"),
  checkOutDate: yup
    .string()
    .matches(ISO_DATE_REGEX, "Check-out must be YYYY-MM-DD")
    .required("Check-out date is required"),
});

export const roomCategoryFormSchema = yup
  .object({
    name: yup
      .string()
      .trim()
      .min(2, "Room category name is required")
      .required("Room category name is required"),
    sampleRoomNumber: yup.string().trim().required("Starting room number is required"),
    nightlyRate: yup
      .number()
      .typeError("Enter a valid nightly rate")
      .min(500, "Minimum nightly rate is ₹500")
      .required("Nightly rate is required"),
    total: yup
      .number()
      .typeError("Enter a valid total room count")
      .integer("Total rooms must be a whole number")
      .min(1, "At least 1 room is required")
      .required("Total rooms is required"),
    occupied: yup.number().typeError("Must be a number").min(0).default(0),
    maintenance: yup.number().typeError("Must be a number").min(0).default(0),
    reserved: yup.number().typeError("Must be a number").min(0).default(0),
  })
  .test(
    "allocation-sum",
    "Occupied + Maintenance + Reserved cannot exceed Total Rooms",
    (val) => {
      if (!val) return true;
      const total = Number(val.total) || 0;
      const used =
        (Number(val.occupied) || 0) +
        (Number(val.maintenance) || 0) +
        (Number(val.reserved) || 0);
      return used <= total;
    }
  );

export const roomUnitIcalSchema = yup.object({
  bookingCom: optionalHttpUrl,
  airbnb: optionalHttpUrl,
  makemytrip: optionalHttpUrl,
});

export const propertyProfileSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Resort name is required")
    .required("Resort name is required"),
  location: yup
    .string()
    .trim()
    .min(2, "Location is required")
    .required("Location is required"),
  managerName: yup.string().trim().min(2, "Manager name is required"),
  email: yup
    .string()
    .trim()
    .test(
      "valid-email",
      "Enter a valid property email",
      (val) => !val || yup.string().email().isValidSync(val)
    ),
  restaurantTables: yup
    .number()
    .typeError("Restaurant tables must be a number")
    .integer()
    .min(0)
    .max(200),
  gstRate: yup
    .number()
    .typeError("GST rate must be a number")
    .min(0, "GST rate cannot be negative")
    .max(28, "GST rate cannot exceed 28%"),
});

export const syncConfigFormSchema = yup.object({
  inboundForwardEmail: yup
    .string()
    .trim()
    .email("Enter a valid forwarding email address")
    .required("Forwarding email is required"),
  icalPollIntervalMin: yup
    .number()
    .typeError("Polling interval must be a number")
    .integer()
    .min(5, "Minimum poll interval is 5 minutes")
    .max(120, "Maximum poll interval is 120 minutes")
    .required(),
});

export const employeeFormSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Employee full name is required")
    .required("Employee name is required"),
  roleTitle: yup
    .string()
    .trim()
    .min(2, "Role title is required")
    .required("Role title is required"),
  duties: yup
    .string()
    .trim()
    .min(3, "Duties description is required")
    .required("Duties description is required"),
  phone: yup
    .string()
    .trim()
    .min(6, "Phone number is required")
    .required("Phone number is required"),
  email: yup
    .string()
    .trim()
    .test(
      "emp-email",
      "Enter a valid email address",
      (val) => !val || yup.string().email().isValidSync(val)
    ),
  monthlySalary: yup
    .number()
    .typeError("Monthly salary must be a valid number")
    .min(0, "Salary cannot be negative")
    .required("Monthly salary is required"),
});

export const inventoryFormSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Stock item name is required")
    .required("Stock item name is required"),
  department: yup.string().oneOf(["Restaurant", "Resort"]).required(),
  category: yup
    .string()
    .trim()
    .min(2, "Category is required")
    .required("Category is required"),
  currentStock: yup
    .number()
    .typeError("Enter a valid current stock count")
    .min(0, "Current stock cannot be negative")
    .required("Current stock is required"),
  requiredQty: yup
    .number()
    .typeError("Enter a valid minimum par count")
    .min(1, "Required quantity must be at least 1")
    .required("Required quantity is required"),
  unit: yup.string().trim().required("Unit is required"),
});

export const bankAccountFormSchema = yup.object({
  bankName: yup
    .string()
    .trim()
    .min(2, "Bank name is required")
    .required("Bank name is required"),
  accountLast4: yup
    .string()
    .trim()
    .matches(/^\d{4}$/, "Enter the last 4 digits of your bank account")
    .required("Last 4 digits are required"),
  ifsc: yup
    .string()
    .trim()
    .uppercase()
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC (e.g. HDFC0000412)")
    .required("IFSC code is required"),
});

export const restockPurchaseFormSchema = yup.object({
  qtyPurchased: yup
    .number()
    .typeError("Enter a valid quantity bought")
    .min(1, "Quantity must be at least 1")
    .required("Quantity purchased is required"),
  totalAmount: yup
    .number()
    .typeError("Enter a valid spend amount in ₹")
    .min(0, "Spend amount cannot be negative")
    .required("Total amount spent is required"),
  date: yup
    .string()
    .matches(ISO_DATE_REGEX, "Date must be YYYY-MM-DD")
    .required("Purchase date is required"),
  supplier: yup.string().trim().min(2, "Vendor name is required").required("Vendor name is required"),
  paymentMethod: yup
    .string()
    .oneOf(["Cash", "UPI / Bank", "Card", "Vendor Credit"])
    .required(),
  paymentStatus: yup.string().oneOf(["Paid", "Pending"]).required(),
  receiptUrl: optionalReceiptUrl,
});

export const expenseFormSchema = yup.object({
  title: yup
    .string()
    .trim()
    .min(2, "Expense description is required")
    .required("Expense title is required"),
  department: yup
    .string()
    .oneOf(["Restaurant", "Hotel"], "Choose Restaurant or Hotel")
    .required("Department is required"),
  category: yup
    .string()
    .trim()
    .min(2, "Category is required")
    .required("Category is required"),
  amount: yup
    .number()
    .typeError("Enter a valid expense amount in ₹")
    .min(1, "Expense amount must be at least ₹1")
    .required("Amount is required"),
  date: yup
    .string()
    .matches(ISO_DATE_REGEX, "Date must be YYYY-MM-DD")
    .required("Expense date is required"),
  supplier: yup.string().trim().required("Supplier / vendor is required"),
  paymentMethod: yup
    .string()
    .oneOf(["Cash", "UPI / Bank", "Card", "Vendor Credit"])
    .required(),
  paymentStatus: yup.string().oneOf(["Paid", "Pending"]).required(),
  receiptUrl: optionalReceiptUrl,
});
