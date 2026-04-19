type FormErrorProps = {
  errors?: string[];
};

export function FormError({ errors }: FormErrorProps) {
  if (!errors?.length) {
    return null;
  }

  return <p className="mt-1 text-sm text-red-700">{errors.join(" ")}</p>;
}
