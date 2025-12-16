import React, { useState, useMemo } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export interface FormField {
  name: string
  label: string
  type: 'text' | 'email' | 'password' | 'number' | 'select' | 'textarea' | 'checkbox' | 'date'
  required?: boolean
  placeholder?: string
  options?: Array<{ value: string; label: string }>
  validation?: {
    min?: number
    max?: number
    pattern?: string
    message?: string
  }
  defaultValue?: any
}

export interface FormGeneratorProps {
  fields: FormField[]
  onSubmit: (data: Record<string, any>) => Promise<any>
  submitLabel?: string
  resetLabel?: string
  className?: string
  renderField?: (field: FormField, value: any, onChange: (value: any) => void, error?: string) => React.ReactNode
  renderSubmit?: (isLoading: boolean, isValid: boolean) => React.ReactNode
  onSuccess?: (data: any) => void
  onError?: (error: Error) => void
}

export interface UseFormOptions {
  fields: FormField[]
  onSubmit: (data: Record<string, any>) => Promise<any>
  onSuccess?: (data: any) => void
  onError?: (error: Error) => void
}

export interface UseFormResult {
  values: Record<string, any>
  errors: Record<string, string>
  isLoading: boolean
  isValid: boolean
  setValue: (name: string, value: any) => void
  setError: (name: string, error: string) => void
  clearError: (name: string) => void
  handleSubmit: (e: React.FormEvent) => void
  reset: () => void
}

// Headless form hook
export function useForm({ fields, onSubmit, onSuccess, onError }: UseFormOptions): UseFormResult {
  const queryClient = useQueryClient()
  
  const initialValues = useMemo(() => {
    return fields.reduce((acc, field) => {
      acc[field.name] = field.defaultValue || (field.type === 'checkbox' ? false : '')
      return acc
    }, {} as Record<string, any>)
  }, [fields])

  const [values, setValues] = useState<Record<string, any>>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const mutation = useMutation({
    mutationFn: onSubmit,
    onSuccess: (data) => {
      queryClient.invalidateQueries()
      onSuccess?.(data)
    },
    onError: (error: Error) => {
      onError?.(error)
    }
  })

  const validateField = (field: FormField, value: any): string | null => {
    if (field.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return `${field.label} is required`
    }

    if (field.validation) {
      const { min, max, pattern, message } = field.validation

      if (typeof value === 'string') {
        if (min && value.length < min) {
          return message || `${field.label} must be at least ${min} characters`
        }
        if (max && value.length > max) {
          return message || `${field.label} must be no more than ${max} characters`
        }
        if (pattern && !new RegExp(pattern).test(value)) {
          return message || `${field.label} format is invalid`
        }
      }

      if (typeof value === 'number') {
        if (min && value < min) {
          return message || `${field.label} must be at least ${min}`
        }
        if (max && value > max) {
          return message || `${field.label} must be no more than ${max}`
        }
      }
    }

    return null
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    fields.forEach(field => {
      const error = validateField(field, values[field.name])
      if (error) {
        newErrors[field.name] = error
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const setValue = (name: string, value: any) => {
    setValues(prev => ({ ...prev, [name]: value }))
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const setError = (name: string, error: string) => {
    setErrors(prev => ({ ...prev, [name]: error }))
  }

  const clearError = (name: string) => {
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[name]
      return newErrors
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (validateForm()) {
      mutation.mutate(values)
    }
  }

  const reset = () => {
    setValues(initialValues)
    setErrors({})
  }

  const isValid = useMemo(() => {
    return fields.every(field => {
      const error = validateField(field, values[field.name])
      return !error
    })
  }, [fields, values])

  return {
    values,
    errors,
    isLoading: mutation.isPending,
    isValid,
    setValue,
    setError,
    clearError,
    handleSubmit,
    reset
  }
}

// Default form field renderer
function DefaultFieldRenderer({ field, value, onChange, error }: {
  field: FormField
  value: any
  onChange: (value: any) => void
  error?: string
}) {
  const baseClassName = "w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
  const errorClassName = error ? "border-red-500" : "border-gray-300"

  switch (field.type) {
    case 'select':
      return (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${baseClassName} ${errorClassName}`}
        >
          <option value="">Select {field.label}</option>
          {field.options?.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )

    case 'textarea':
      return (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={`${baseClassName} ${errorClassName} min-h-[100px]`}
          rows={4}
        />
      )

    case 'checkbox':
      return (
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
      )

    default:
      return (
        <input
          type={field.type}
          value={value}
          onChange={(e) => onChange(field.type === 'number' ? Number(e.target.value) : e.target.value)}
          placeholder={field.placeholder}
          className={`${baseClassName} ${errorClassName}`}
        />
      )
  }
}

// Default UI component
export function FormGenerator({
  fields,
  onSubmit,
  submitLabel = 'Submit',
  resetLabel = 'Reset',
  className = '',
  renderField,
  renderSubmit,
  onSuccess,
  onError
}: FormGeneratorProps) {
  const {
    values,
    errors,
    isLoading,
    isValid,
    setValue,
    handleSubmit,
    reset
  } = useForm({ fields, onSubmit, onSuccess, onError })

  return (
    <form onSubmit={handleSubmit} className={`space-y-4 ${className}`}>
      {fields.map((field) => (
        <div key={field.name} className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          
          {renderField ? (
            renderField(field, values[field.name], (value) => setValue(field.name, value), errors[field.name])
          ) : (
            <DefaultFieldRenderer
              field={field}
              value={values[field.name]}
              onChange={(value) => setValue(field.name, value)}
              error={errors[field.name]}
            />
          )}
          
          {errors[field.name] && (
            <p className="text-red-500 text-sm">{errors[field.name]}</p>
          )}
        </div>
      ))}

      <div className="flex space-x-2 pt-4">
        {renderSubmit ? (
          renderSubmit(isLoading, isValid)
        ) : (
          <>
            <button
              type="submit"
              disabled={isLoading || !isValid}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Submitting...' : submitLabel}
            </button>
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {resetLabel}
            </button>
          </>
        )}
      </div>
    </form>
  )
}

export default FormGenerator