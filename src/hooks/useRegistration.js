import { useCallback, useState } from 'react'

// Only admin roles are permitted to register via this portal
export const ADMIN_ROLES = ['SUPER_ADMIN', 'LMS_ADMIN']

const EMPLOYEE_ID_PATTERN = /^EMP-\d{4,}$/i
const MOBILE_PATTERN = /^[\d\s+()-]{8,20}$/

const INITIAL_FORM = {
  employeeId: '',
  fullName: '',
  mobileNumber: '',
  role: 'LMS_ADMIN',
  password: '',
  confirmPassword: '',
}

export function useRegistration() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  const setField = useCallback((name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setTouched((prev) => ({ ...prev, [name]: true }))
  }, [])

  const validate = useCallback((values = form) => {
    const next = {}

    const employeeId = values.employeeId.trim().toUpperCase()
    if (!employeeId) {
      next.employeeId = 'Employee ID is required'
    } else if (!EMPLOYEE_ID_PATTERN.test(employeeId)) {
      next.employeeId = 'Use format EMP-#### (e.g. EMP-5001)'
    }

    if (!values.fullName.trim()) {
      next.fullName = 'Full name is required'
    } else if (values.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters'
    }

    const mobile = values.mobileNumber.trim()
    if (!mobile) {
      next.mobileNumber = 'Mobile number is required'
    } else if (!MOBILE_PATTERN.test(mobile)) {
      next.mobileNumber = 'Enter a valid mobile number'
    } else if (mobile.replace(/\D/g, '').length < 8) {
      next.mobileNumber = 'Mobile number must have at least 8 digits'
    }

    if (!ADMIN_ROLES.includes(values.role)) {
      next.role = 'Select a valid admin role'
    }

    const password = values.password ?? ''
    if (!password) {
      next.password = 'Password is required'
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters'
    }

    const confirmPassword = values.confirmPassword ?? ''
    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password'
    } else if (password && confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match'
    }

    return next
  }, [form])

  const validateField = useCallback(
    (name) => {
      const all = validate()
      setErrors((prev) => ({ ...prev, [name]: all[name] }))
      return !all[name]
    },
    [validate],
  )

  const validateAll = useCallback(() => {
    const next = validate()
    setErrors(next)
    setTouched({
      employeeId: true,
      fullName: true,
      mobileNumber: true,
      role: true,
      password: true,
      confirmPassword: true,
    })
    return Object.keys(next).length === 0
  }, [validate])

  const resetForm = useCallback(() => {
    setForm(INITIAL_FORM)
    setErrors({})
    setTouched({})
  }, [])

  const payloadFromForm = useCallback(() => {
    return {
      employee_id: form.employeeId.trim().toUpperCase(),
      full_name: form.fullName.trim(),
      mobile_number: form.mobileNumber.trim(),
      role: form.role,
      password: form.password,
    }
  }, [form])

  return {
    form,
    errors,
    touched,
    setField,
    validateField,
    validateAll,
    resetForm,
    payloadFromForm,
  }
}
