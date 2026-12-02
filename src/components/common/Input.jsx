import React, { useState } from 'react';
import { TextField, InputAdornment, IconButton } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

const Input = ({
  label,
  value,
  onChange,
  error = false,
  helperText = '',
  type = 'text',
  placeholder = '',
  multiline = false,
  rows = 1,
  select = false,
  children,
  isPassword = false,
  startAdornment,
  endAdornment,
  InputProps: customInputProps,
  InputLabelProps: customInputLabelProps,
  SelectProps: customSelectProps,
  slotProps: customSlotProps,
  required = false,
  fullWidth = true,
  disabled = false,
  size = 'medium',
  name,
  id,
  sx = {},
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const computedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  const finalEndAdornment = isPassword ? (
    <InputAdornment position="end">
      <IconButton
        onClick={handleTogglePassword}
        edge="end"
        aria-label="toggle password visibility"
        size="small"
      >
        {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
      </IconButton>
    </InputAdornment>
  ) : (
    endAdornment
  );

  const inputSlotProps = {
    ...(startAdornment && {
      startAdornment: <InputAdornment position="start">{startAdornment}</InputAdornment>
    }),
    ...(finalEndAdornment && {
      endAdornment: finalEndAdornment
    }),
    ...customInputProps,
    ...customSlotProps?.input
  };

  const selectSlotProps = {
    ...customSelectProps,
    ...customSlotProps?.select
  };

  const inputLabelSlotProps = {
    ...customInputLabelProps,
    ...customSlotProps?.inputLabel
  };

  return (
    <TextField
      id={id || name}
      name={name}
      label={label}
      value={value}
      onChange={onChange}
      error={Boolean(error)}
      helperText={helperText}
      type={computedType}
      placeholder={placeholder}
      multiline={multiline}
      rows={rows}
      select={select}
      required={required}
      fullWidth={fullWidth}
      disabled={disabled}
      size={size}
      slotProps={{
        ...customSlotProps,
        select: selectSlotProps,
        inputLabel: inputLabelSlotProps,
        input: inputSlotProps
      }}
      sx={{
        '& .MuiOutlinedInput-root': {
          borderRadius: '8px',
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </TextField>
  );
};

export default Input;
