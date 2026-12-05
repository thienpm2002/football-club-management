function AuthDivider({ children }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-surface-dim/70" />
      </div>
      <div className="relative flex justify-center text-label-md uppercase">
        <span className="whitespace-nowrap bg-card px-3 font-medium tracking-wide text-outline">{children}</span>
      </div>
    </div>
  )
}

export default AuthDivider