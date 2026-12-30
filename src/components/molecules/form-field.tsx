import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { cn } from "@/lib/utils"

type FieldFrameProps = {
  id: string
  label: string
  hint?: string
  error?: string | null
  className?: string
  labelClassName?: string
  /** Classes du champ lui-même. */
  controlClassName?: string
}

function describedBy(id: string, hint?: string, error?: string | null) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined
}

function FieldFrame({
  id,
  label,
  hint,
  error,
  className,
  labelClassName,
  children,
}: FieldFrameProps & { children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Label className={cn("text-sm font-semibold", labelClassName)} htmlFor={id}>
        {label}
      </Label>
      {children}
      {hint && (
        <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <FieldError className={labelClassName} id={`${id}-error`}>
        {error}
      </FieldError>
    </div>
  )
}

/** Message d'erreur annoncé aux lecteurs d'écran ; ne rend rien quand il est vide. */
export function FieldError({
  children,
  className,
  id,
}: {
  children?: React.ReactNode
  className?: string
  id?: string
}) {
  return children ? (
    <p className={cn("text-sm font-medium text-destructive", className)} id={id} role="alert">
      {children}
    </p>
  ) : null
}

/** Champ de formulaire public : libellé, saisie de 48 px en 16 px, aide et erreur reliées. */
export function FormField({
  id,
  label,
  hint,
  error,
  className,
  labelClassName,
  controlClassName,
  onValueChange,
  trailing,
  type,
  ...props
}: FieldFrameProps &
  Omit<React.ComponentProps<typeof Input>, "className" | "id"> & {
    onValueChange?: (value: string) => void
    /** Action posée dans le champ, à droite (afficher le mot de passe, par exemple). */
    trailing?: React.ReactNode
  }) {
  return (
    <FieldFrame {...{ id, label, hint, error, className, labelClassName }}>
      <div className="relative flex items-center">
        <Input
          aria-describedby={describedBy(id, hint, error)}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          className={cn(
            "h-12 px-3 text-base md:text-base",
            type === "file" && "bg-background py-2.5 text-sm file:mr-3 file:text-sm md:text-sm",
            trailing && "pr-13",
            controlClassName,
          )}
          id={id}
          onChange={(event) => onValueChange?.(event.target.value)}
          type={type}
          {...props}
        />
        {trailing && <div className="absolute right-0.5">{trailing}</div>}
      </div>
    </FieldFrame>
  )
}

/** Même contrat que `FormField`, pour un texte long. */
export function FormTextarea({
  id,
  label,
  hint,
  error,
  className,
  labelClassName,
  controlClassName,
  onValueChange,
  ...props
}: FieldFrameProps &
  Omit<React.ComponentProps<typeof Textarea>, "className" | "onChange" | "id"> & {
    onValueChange: (value: string) => void
  }) {
  return (
    <FieldFrame {...{ id, label, hint, error, className, labelClassName }}>
      <Textarea
        aria-describedby={describedBy(id, hint, error)}
        aria-invalid={error ? true : undefined}
        className={cn("min-h-24 px-3 py-3 text-base md:text-base", controlClassName)}
        id={id}
        onChange={(event) => onValueChange(event.target.value)}
        {...props}
      />
    </FieldFrame>
  )
}
