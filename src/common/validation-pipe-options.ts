import { BadRequestException } from "@nestjs/common"
import { ValidationError } from "class-validator"

import { ErrorCode } from "../utils/constants"

type UseCaseError = {
  failureType: string
  property: string
}

export const validationPipeOptions = {
  exceptionFactory: (errors: ValidationError[]) => {
    const useCaseName = errors[0].target?.constructor.name || "Unknown"
    let result: Record<string, UseCaseError> = {}

    const extractErrors = (
      errors: Array<ValidationError>,
      parentPropertyPath?: string,
    ) => {
      for (const error of errors) {
        const fullPropertyPath = parentPropertyPath
          ? `${parentPropertyPath}.${error.property}`
          : error.property

        if (error.children && error.children.length > 0) {
          extractErrors(error.children, fullPropertyPath)
          continue
        }

        const constraints = error.constraints || {}
        for (const [failureType] of Object.entries(constraints)) {
          result = {
            ...result,
            [fullPropertyPath]: {
              failureType,
              property: fullPropertyPath,
            },
          }
        }
      }
    }

    extractErrors(errors)

    return new BadRequestException({
      code: ErrorCode.INVALID_INPUT,
      payload: result,
      useCaseName,
    })
  },
  stopAtFirstError: true,
}
