import type { ParamList } from "@/lib/statistics-params";

type HiddenParamsProps = {
  params: ParamList;
};

export default function HiddenParams({ params }: HiddenParamsProps) {
  return (
    <>
      {params.map(([name, value]) => (
        <input
          key={`${name}-${value}`}
          type="hidden"
          name={name}
          value={value}
        />
      ))}
    </>
  );
}
