type Props = {
  type: "success" | "error";
  message: string;
};

export default function Alert({ type, message }: Props) {
  return (
    <div
      className={`p-3 rounded-md text-white ${
        type === "success" ? "bg-green-600" : "bg-red-600"
      }`}
    >
      {message}
    </div>
  );
}
