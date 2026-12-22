import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import Modal from '@/shared/components/common/Modal'
import TextField from '@/shared/components/common/TextField'
import TextAreaField from '@/shared/components/common/TextAreaField'
import SelectField from '@/shared/components/common/SelectField'
import Alert from '@/shared/components/common/Alert'
import { Button } from '@/shared/components/ui/button'

import {
  contributionCampaignSchema,
} from '@/features/finance/schemas/contributionCampaign.schema'

import {
  applyApiValidationErrors,
  applyBusinessErrorToForm,
} from '@/shared/lib/errors/api-error'

function getDefaultValues() {
  return {
    name: '',
    description: '',
    campaignType: 'MONTHLY',
    periodMonth: String(new Date().getMonth() + 1),
    periodYear: String(new Date().getFullYear()),
    startAt: '',
    endAt: '',
  }
}

function toDateTimeInput(value) {
  return value ? String(value).slice(0, 16) : ''
}

function ManagerCampaignFormModal({
  open,
  onOpenChange,
  campaign,
  onSubmit,
  isSubmitting,
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: {
      errors,
      isSubmitting: formSubmitting,
    },
  } = useForm({
    resolver: zodResolver(contributionCampaignSchema),
    mode: 'onTouched',
    defaultValues: getDefaultValues(),
  })

  const campaignType = useWatch({
    control,
    name: 'campaignType',
  })

  const description = useWatch({
    control,
    name: 'description',
    defaultValue: '',
  })

  const isMonthly = campaignType === 'MONTHLY'
  const busy = isSubmitting || formSubmitting

  useEffect(() => {
    if (!open) return

    if (campaign) {
      reset({
        name: campaign.name ?? '',
        description: campaign.description ?? '',
        campaignType: campaign.campaignType,
        periodMonth: campaign.periodMonth
          ? String(campaign.periodMonth)
          : '',
        periodYear: campaign.periodYear
          ? String(campaign.periodYear)
          : '',
        startAt: toDateTimeInput(campaign.startAt),
        endAt: toDateTimeInput(campaign.endAt),
      })
    } else {
      reset(getDefaultValues())
    }
  }, [open, campaign, reset])

  function handleOpenChange(nextOpen) {
    if (busy) return

    if (!nextOpen) {
      reset(getDefaultValues())
    }

    onOpenChange(nextOpen)
  }

  async function submit(payload) {
    try {
      await onSubmit(payload)
      onOpenChange(false)
    } catch (error) {
      const handled = applyApiValidationErrors(
        error,
        setError,
        {
          allowedFields: [
            'name',
            'description',
            'campaignType',
            'periodMonth',
            'periodYear',
            'startAt',
            'endAt',
          ],
          fallbackMessage: 'Dữ liệu đợt đóng góp không hợp lệ.',
        },
      )

      if (!handled) {
        applyBusinessErrorToForm(error, setError, {
          fieldMap: {
            CAMPAIGN_MONTH_ALREADY_EXISTS: 'periodMonth',
            INVALID_CAMPAIGN_PERIOD: 'periodMonth',
            INVALID_END_AT: 'endAt',
          },
          fallbackMessage:
            'Không thể lưu đợt đóng góp. Vui lòng thử lại.',
        })
      }
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={
        campaign
          ? 'Chỉnh sửa đợt đóng góp'
          : 'Tạo đợt đóng góp'
      }
      description={
        campaign
          ? 'Chỉ có thể chỉnh sửa đợt đóng góp ở trạng thái bản nháp.'
          : 'Tạo một đợt đóng góp mới cho câu lạc bộ.'
      }
      className="max-w-2xl"
    >
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="space-y-5"
      >
        <TextField
          id="campaign-name"
          label="Tên đợt đóng góp"
          required
          maxLength={150}
          placeholder="Ví dụ: Quỹ sinh hoạt tháng 12/2026"
          error={errors.name?.message}
          disabled={busy}
          {...register('name')}
        />

        <div>
          <TextAreaField
            id="campaign-description"
            label="Mô tả"
            hint={`${description.length}/5000`}
            rows={4}
            maxLength={5000}
            placeholder="Nhập mục đích và nội dung của đợt đóng góp..."
            error={errors.description?.message}
            disabled={busy}
            {...register('description')}
          />
        </div>

        <SelectField
          id="campaign-type"
          label="Loại đợt đóng góp"
          disabled={busy}
          error={errors.campaignType?.message}
          options={[
            {
              value: 'MONTHLY',
              label: 'Đóng góp định kỳ',
            },
            {
              value: 'SUPPLEMENTARY',
              label: 'Đóng góp bổ sung',
            },
          ]}
          {...register('campaignType')}
        />

        {isMonthly && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="campaign-month"
              label="Tháng đóng góp"
              required
              type="number"
              min="1"
              max="12"
              disabled={busy}
              error={errors.periodMonth?.message}
              {...register('periodMonth')}
            />

            <TextField
              id="campaign-year"
              label="Năm đóng góp"
              required
              type="number"
              min="1"
              max="65535"
              disabled={busy}
              error={errors.periodYear?.message}
              {...register('periodYear')}
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="campaign-start-at"
            label="Thời gian bắt đầu"
            required
            type="datetime-local"
            disabled={busy}
            error={errors.startAt?.message}
            {...register('startAt')}
          />

          <TextField
            id="campaign-end-at"
            label="Thời gian kết thúc dự kiến"
            type="datetime-local"
            disabled={busy}
            error={errors.endAt?.message}
            {...register('endAt')}
          />
        </div>

        {errors.root?.server && (
          <Alert>{errors.root.server.message}</Alert>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-surface-dim/60 pt-4">
          <Button
            type="button"
            variant="soft"
            size="cta"
            disabled={busy}
            onClick={() => handleOpenChange(false)}
          >
            Hủy
          </Button>

          <Button
            type="submit"
            size="cta"
            disabled={busy}
          >
            {busy
              ? 'Đang lưu...'
              : campaign
                ? 'Lưu thay đổi'
                : 'Tạo đợt đóng góp'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default ManagerCampaignFormModal