import SelectField from '@/shared/components/common/SelectField'
import ExpenseFilters from '@/features/finance/components/expense/ExpenseFilters'

function ManagerExpenseFilters({
  paidById,
  onPaidByChange,
  members,
  ...props
}) {
  return (
    <div className="space-y-3">
      <ExpenseFilters {...props} />

      <SelectField
        id="expense-paid-by-filter"
        label="Người thực hiện chi"
        value={paidById}
        onChange={(event) => onPaidByChange(event.target.value)}
        options={[
          { value: 'ALL', label: 'Tất cả người thực hiện' },
          ...members.map((member) => ({
            value: String(member.userId),
            label: member.displayName,
          })),
        ]}
      />
    </div>
  )
}

export default ManagerExpenseFilters
