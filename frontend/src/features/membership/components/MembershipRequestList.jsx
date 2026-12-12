import MembershipRequestCard from '@/features/membership/components/MembershipRequestCard'

function MembershipRequestList({ requests, onCancel }) {
  return (
    <div className="space-y-4">
      {requests.map((request) => (
        <MembershipRequestCard
          key={request.id}
          request={request}
          onCancel={onCancel}
        />
      ))}
    </div>
  )
}

export default MembershipRequestList