const SelectField = ({ label, name, options = [], ...props }) => {
  return (
    <div>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-slate-700 mb-2"
        >
          {label}
        </label>
      )}
      <select
        id={name}
        name={name}
        {...props}
        className="w-full h-10 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
      >
        {options.map((option) => {
          const value = typeof option === "object" ? option.value : option;
          const text = typeof option === "object" ? option.label : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </div>
  );
};

export default SelectField;
